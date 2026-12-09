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
import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  Droplets,
  GripVertical,
  MapPin,
  Pencil,
  Sun,
  Trash2,
  type LucideIcon,
} from "lucide-react";
import {
  WEATHER_LABELS,
  type ActivityView,
  type WeatherKind,
  type WeatherView,
} from "@/lib/trip-types";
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

const DAY_ACCENTS = [
  {
    strip: "from-emerald-400 to-teal-500",
    soft: "from-emerald-500/[0.07] to-transparent",
    chip: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
    dot: "bg-emerald-500",
    hover: "hover:border-emerald-400/60",
  },
  {
    strip: "from-sky-400 to-indigo-500",
    soft: "from-sky-500/[0.07] to-transparent",
    chip: "bg-sky-500/10 text-sky-700 dark:text-sky-300",
    dot: "bg-sky-500",
    hover: "hover:border-sky-400/60",
  },
  {
    strip: "from-amber-400 to-orange-500",
    soft: "from-amber-500/[0.08] to-transparent",
    chip: "bg-amber-500/10 text-amber-700 dark:text-amber-300",
    dot: "bg-amber-500",
    hover: "hover:border-amber-400/60",
  },
  {
    strip: "from-rose-400 to-pink-500",
    soft: "from-rose-500/[0.07] to-transparent",
    chip: "bg-rose-500/10 text-rose-700 dark:text-rose-300",
    dot: "bg-rose-500",
    hover: "hover:border-rose-400/60",
  },
  {
    strip: "from-violet-400 to-purple-500",
    soft: "from-violet-500/[0.07] to-transparent",
    chip: "bg-violet-500/10 text-violet-700 dark:text-violet-300",
    dot: "bg-violet-500",
    hover: "hover:border-violet-400/60",
  },
  {
    strip: "from-cyan-400 to-blue-500",
    soft: "from-cyan-500/[0.07] to-transparent",
    chip: "bg-cyan-500/10 text-cyan-700 dark:text-cyan-300",
    dot: "bg-cyan-500",
    hover: "hover:border-cyan-400/60",
  },
] as const;

type DayAccent = (typeof DAY_ACCENTS)[number];

function SortableActivity({
  tripId,
  dayId,
  activity,
  accent,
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
  accent: DayAccent;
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
      className={`flex items-start gap-2 rounded-xl border bg-muted/40 px-3 py-2 shadow-sm transition-shadow hover:shadow ${accent.hover} ${isDragging ? "opacity-60" : ""}`}
    >
      <span aria-hidden className={`mt-2.5 size-2 shrink-0 rounded-full ${accent.dot}`} />
      {canEdit && (
        <button
          type="button"
          {...attributes}
          {...listeners}
          aria-label="Drag to move this activity"
          className="mt-0.5 cursor-grab touch-none text-muted-foreground transition-colors hover:text-foreground active:cursor-grabbing"
        >
          <GripVertical className="size-4" />
        </button>
      )}
      <div className="min-w-0 flex-1">
        <p className="font-medium">{activity.name}</p>
        {startTimeLabel && <p className="text-xs text-muted-foreground">{startTimeLabel}</p>}
        {activity.locationName && (
          <p className="mt-0.5 flex items-center gap-1 text-sm text-muted-foreground">
            <MapPin className="size-3.5 shrink-0" aria-hidden />
            {activity.locationName}
          </p>
        )}
        {activity.description && <RichTextContent html={activity.description} className="mt-1" />}
        {activity.cost && (
          <p
            className={`mt-1.5 inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${accent.chip}`}
          >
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

const WEATHER_ICONS: Record<WeatherKind, LucideIcon> = {
  clear: Sun,
  "mainly-clear": CloudSun,
  "partly-cloudy": CloudSun,
  overcast: Cloud,
  fog: CloudFog,
  drizzle: CloudDrizzle,
  rain: CloudRain,
  snow: CloudSnow,
  thunderstorm: CloudLightning,
  unknown: CloudSun,
};

function WeatherSummary({
  weather,
  located,
}: {
  weather: WeatherView | null | undefined;
  located: boolean;
}) {
  if (weather) {
    const Icon = WEATHER_ICONS[weather.kind];
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border bg-background/70 px-2.5 py-1 text-xs text-muted-foreground">
        <Icon className="size-3.5 text-foreground/70" aria-hidden />
        <span className="font-semibold text-foreground">{WEATHER_LABELS[weather.kind]}</span>
        <span>
          {Math.round(weather.tempMax)}° / {Math.round(weather.tempMin)}°
        </span>
        {weather.precipProb != null && (
          <span className="inline-flex items-center gap-0.5">
            <Droplets className="size-3 text-sky-500" aria-hidden />
            {weather.precipProb}%
          </span>
        )}
      </span>
    );
  }
  if (!located) return null;
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-dashed px-2.5 py-1 text-xs text-muted-foreground">
      <CloudSun className="size-3.5" aria-hidden />
      Forecast available closer to your trip
    </span>
  );
}

function DayColumn({
  tripId,
  day,
  accent,
  canEdit,
  editingId,
  onEdit,
  onCancelEdit,
  onSavedEdit,
  onDelete,
}: {
  tripId: string;
  day: DayBoard;
  accent: DayAccent;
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
  // Fixed locale + UTC keep server and client renders identical.
  const dayDate = new Date(`${day.dateLabel}T00:00:00Z`);
  const weekday = dayDate.toLocaleDateString("en-NZ", { weekday: "short", timeZone: "UTC" });
  const prettyDate = dayDate.toLocaleDateString("en-NZ", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
  const located = day.activities.some((a) => a.latitude && a.longitude);

  return (
    <section
      ref={setNodeRef}
      className={`relative flex flex-col gap-3 overflow-hidden rounded-2xl border bg-card bg-gradient-to-b ${accent.soft} p-4 shadow-sm transition-shadow ${
        isOver && canEdit ? "ring-2 ring-primary/50" : ""
      }`}
    >
      <div aria-hidden className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${accent.strip}`} />
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2">
          <span className="font-semibold">{prettyDate}</span>
          <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${accent.chip}`}>
            {weekday}
          </span>
        </h2>
        <div className="flex items-center gap-2">
          <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${accent.chip}`}>
            {day.activities.length} {day.activities.length === 1 ? "activity" : "activities"}
          </span>
          {canEdit && <DeleteDayButton tripId={tripId} dayId={day.id} />}
        </div>
      </div>
      <WeatherSummary weather={day.weather} located={located} />
      <SortableContext items={day.activities.map((a) => a.id)} strategy={verticalListSortingStrategy}>
        <ul className="flex min-h-12 flex-col gap-2">
          {day.activities.map((activity) => (
            <SortableActivity
              key={activity.id}
              tripId={tripId}
              dayId={day.id}
              activity={activity}
              accent={accent}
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
              {canEdit
                ? "Nothing planned yet — drag an activity in, or dream up today's highlight below."
                : "No activities yet this day."}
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
        {board.map((day, index) => (
          <DayColumn
            key={day.id}
            tripId={tripId}
            day={day}
            accent={DAY_ACCENTS[index % DAY_ACCENTS.length] ?? DAY_ACCENTS[0]}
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
