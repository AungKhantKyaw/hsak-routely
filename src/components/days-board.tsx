"use client";

import { useId, useState, useSyncExternalStore, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  closestCenter,
  pointerWithin,
  useDroppable,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { SortableContext, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Pencil, Trash2 } from "lucide-react";
import type { ActivityView } from "@/lib/trip-types";
import {
  locateActivity,
  moveActivityToDay,
  reorderActivityWithinDay,
  type DayBoard,
} from "@/lib/activity-board";
import { deleteActivity, reorderActivitiesAcrossDays } from "@/server/actions/trips";
import { ActivityForm } from "@/components/activity-form";
import { RichTextContent } from "@/components/rich-text-content";
import { DeleteDayButton } from "@/components/day-controls";
import { Button } from "@/components/ui/button";

const collisionDetection: CollisionDetection = (args) => {
  const pointer = pointerWithin(args);
  return pointer.length > 0 ? pointer : closestCenter(args);
};

const DAY_PREFIX = "day:";

function SortableActivity({
  tripId,
  dayId,
  activity,
  canEdit,
  isEditing,
  onEdit,
  onCancelEdit,
  onSavedEdit,
  onDelete,
}: {
  tripId: string;
  dayId: string;
  activity: ActivityView;
  canEdit: boolean;
  isEditing: boolean;
  onEdit: (id: string) => void;
  onCancelEdit: () => void;
  onSavedEdit: () => void;
  onDelete: (id: string) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: activity.id,
    disabled: !canEdit || isEditing,
  });
  // Locale-formatted times can differ between server and browser; hold off
  // until after hydration so the text node always matches.
  const hydrated = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const startTimeLabel =
    hydrated && activity.startTime
      ? new Date(activity.startTime).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
      : null;

  if (isEditing) {
    return (
      <li ref={setNodeRef} style={{ transform: CSS.Translate.toString(transform), transition }}>
        <ActivityForm
          tripId={tripId}
          dayId={dayId}
          activity={activity}
          onCancel={onCancelEdit}
          onSaved={onSavedEdit}
        />
      </li>
    );
  }

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={`flex items-start gap-2 rounded-lg border px-3 py-2 ${isDragging ? "opacity-60" : ""}`}
    >
      {canEdit && (
        <button
          type="button"
          {...attributes}
          {...listeners}
          aria-label="Drag to move this activity"
          className="mt-0.5 cursor-grab touch-none text-muted-foreground active:cursor-grabbing"
        >
          <GripVertical className="size-4" />
        </button>
      )}
      <div className="min-w-0 flex-1">
        <p className="font-medium">{activity.name}</p>
        {startTimeLabel && <p className="text-xs text-muted-foreground">{startTimeLabel}</p>}
        {activity.locationName && <p className="text-sm text-muted-foreground">{activity.locationName}</p>}
        {activity.description && <RichTextContent html={activity.description} className="mt-1" />}
        {activity.cost && (
          <p className="text-sm font-medium">
            {activity.currency} {Number(activity.cost).toFixed(2)}
          </p>
        )}
      </div>
      {canEdit && (
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Edit ${activity.name}`}
            onClick={() => onEdit(activity.id)}
          >
            <Pencil className="size-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Delete ${activity.name}`}
            onClick={() => onDelete(activity.id)}
          >
            <Trash2 className="size-4" />
          </Button>
        </div>
      )}
    </li>
  );
}

function DayColumn({
  tripId,
  day,
  canEdit,
  editingId,
  onEdit,
  onCancelEdit,
  onSavedEdit,
  onDelete,
}: {
  tripId: string;
  day: DayBoard;
  canEdit: boolean;
  editingId: string | null;
  onEdit: (id: string) => void;
  onCancelEdit: () => void;
  onSavedEdit: () => void;
  onDelete: (id: string) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: `${DAY_PREFIX}${day.id}`,
    disabled: !canEdit,
  });

  return (
    <section
      ref={setNodeRef}
      className={`flex flex-col gap-3 rounded-xl border p-4 transition-shadow ${
        isOver && canEdit ? "ring-2 ring-primary/50" : ""
      }`}
    >
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">{day.dateLabel}</h2>
        {canEdit && <DeleteDayButton tripId={tripId} dayId={day.id} />}
      </div>
      <SortableContext items={day.activities.map((a) => a.id)} strategy={verticalListSortingStrategy}>
        <ul className="flex min-h-12 flex-col gap-2">
          {day.activities.map((activity) => (
            <SortableActivity
              key={activity.id}
              tripId={tripId}
              dayId={day.id}
              activity={activity}
              canEdit={canEdit}
              isEditing={editingId === activity.id}
              onEdit={onEdit}
              onCancelEdit={onCancelEdit}
              onSavedEdit={onSavedEdit}
              onDelete={onDelete}
            />
          ))}
          {day.activities.length === 0 && (
            <li className="rounded-lg border border-dashed px-3 py-2 text-sm text-muted-foreground">
              {canEdit ? "Drop activities here, or add one below." : "No activities yet this day."}
            </li>
          )}
        </ul>
      </SortableContext>
      {canEdit && <ActivityForm tripId={tripId} dayId={day.id} />}
    </section>
  );
}

/**
 * All days in one DndContext so activities can be dragged within a day and
 * moved between days. Drag-over live-moves the card between columns; on drop
 * the target day's final order is persisted in one transaction.
 * The parent remounts this board (via `key`) when server data changes.
 */
export function TripDaysBoard({
  tripId,
  days,
  canEdit,
}: {
  tripId: string;
  days: DayBoard[];
  canEdit: boolean;
}) {
  const router = useRouter();
  const [board, setBoard] = useState(days);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }));
  // dnd-kit derives aria-describedby ids from a module counter unless the
  // context gets an explicit id — that counter diverges between server and
  // client during hydration. React's useId is hydration-stable, so pass it in.
  const dndContextId = useId().replace(/:/g, "");

  const activeActivity = activeId
    ? (board.flatMap((d) => d.activities).find((a) => a.id === activeId) ?? null)
    : null;

  const dayIdOf = (current: DayBoard[], id: string): string | null => {
    if (id.startsWith(DAY_PREFIX)) return id.slice(DAY_PREFIX.length);
    return locateActivity(current, id)?.dayId ?? null;
  };

  function onDragStart(event: DragStartEvent) {
    setActiveId(String(event.active.id));
  }

  function onDragOver(event: DragOverEvent) {
    const { active, over } = event;
    if (!canEdit || !over) return;
    const activeLoc = locateActivity(board, String(active.id));
    if (!activeLoc) return;
    const overId = String(over.id);
    const overDayId = dayIdOf(board, overId);
    if (!overDayId || overDayId === activeLoc.dayId) return;

    const targetDay = board.find((d) => d.id === overDayId);
    const index = overId.startsWith(DAY_PREFIX)
      ? (targetDay?.activities.length ?? 0)
      : (locateActivity(board, overId)?.index ?? 0);
    setBoard(moveActivityToDay(board, String(active.id), overDayId, index));
  }

  function onDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    setActiveId(null);
    if (!over) {
      setBoard(days);
      return;
    }
    const activeIdStr = String(active.id);
    const overId = String(over.id);
    const activeLoc = locateActivity(board, activeIdStr);
    if (!activeLoc) {
      setBoard(days);
      return;
    }

    let finalBoard = board;
    let targetDayId = activeLoc.dayId;

    if (overId.startsWith(DAY_PREFIX)) {
      targetDayId = overId.slice(DAY_PREFIX.length);
      const targetDay = board.find((d) => d.id === targetDayId);
      if (!targetDay) {
        setBoard(days);
        return;
      }
      finalBoard =
        activeLoc.dayId === targetDayId
          ? reorderActivityWithinDay(board, targetDayId, activeLoc.index, targetDay.activities.length - 1)
          : moveActivityToDay(board, activeIdStr, targetDayId, targetDay.activities.length);
    } else if (activeIdStr !== overId) {
      const overLoc = locateActivity(board, overId);
      if (!overLoc) {
        setBoard(days);
        return;
      }
      targetDayId = overLoc.dayId;
      finalBoard =
        activeLoc.dayId === overLoc.dayId
          ? reorderActivityWithinDay(board, overLoc.dayId, activeLoc.index, overLoc.index)
          : moveActivityToDay(board, activeIdStr, overLoc.dayId, overLoc.index);
    }

    setBoard(finalBoard);
    const target = finalBoard.find((d) => d.id === targetDayId);
    if (!target) return;
    const orderedIds = target.activities.map((a) => a.id);

    startTransition(async () => {
      const result = await reorderActivitiesAcrossDays(tripId, {
        days: [{ dayId: targetDayId, orderedIds }],
      });
      if (!result.ok) setBoard(days);
      router.refresh();
    });
  }

  function onDragCancel() {
    setActiveId(null);
    setBoard(days);
  }

  function onDelete(id: string) {
    if (editingId === id) setEditingId(null);
    setBoard(
      board.map((day) => ({ ...day, activities: day.activities.filter((a) => a.id !== id) })),
    );
    startTransition(async () => {
      const result = await deleteActivity(tripId, id);
      if (!result.ok) setBoard(days);
      router.refresh();
    });
  }

  return (
    <DndContext
      id={dndContextId}
      sensors={sensors}
      collisionDetection={collisionDetection}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragEnd={onDragEnd}
      onDragCancel={onDragCancel}
    >
      <div className="flex flex-col gap-6">
        {board.map((day) => (
          <DayColumn
            key={day.id}
            tripId={tripId}
            day={day}
            canEdit={canEdit}
            editingId={editingId}
            onEdit={setEditingId}
            onCancelEdit={() => setEditingId(null)}
            onSavedEdit={() => setEditingId(null)}
            onDelete={onDelete}
          />
        ))}
      </div>
      <DragOverlay>
        {activeActivity ? (
          <div className="flex items-center gap-2 rounded-lg border bg-background px-3 py-2 shadow-lg">
            <GripVertical className="size-4 text-muted-foreground" />
            <span className="font-medium">{activeActivity.name}</span>
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
