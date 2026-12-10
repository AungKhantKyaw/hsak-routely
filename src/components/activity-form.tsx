"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { ActivityView } from "@/lib/trip-types";
import { createActivity, updateActivity } from "@/server/actions/trips";
import { RichTextEditor } from "@/components/rich-text-editor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const ACTIVITY_IDEAS = [
  "Beach walk",
  "Food tour",
  "Sunset viewpoint",
  "Local market",
  "Museum visit",
  "Scenic day trip",
];

function toDateTimeLocalInput(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function ActivityForm({
  tripId,
  dayId,
  activity,
  onCancel,
  onSaved,
}: {
  tripId: string;
  dayId: string;
  activity?: ActivityView;
  onCancel?: () => void;
  onSaved?: () => void;
}) {
  const router = useRouter();
  const isEditing = Boolean(activity);
  const [name, setName] = useState(activity?.name ?? "");
  const [description, setDescription] = useState(activity?.description ?? "");
  const [locationName, setLocationName] = useState(activity?.locationName ?? "");
  const [startTime, setStartTime] = useState(() => toDateTimeLocalInput(activity?.startTime ?? null));
  const [cost, setCost] = useState(activity?.cost ?? "");
  const [currency, setCurrency] = useState(activity?.currency || "NZD");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(form: React.FormEvent) {
    form.preventDefault();
    setError(null);
    setPending(true);
    try {
      const normalizedStartTime = startTime ? new Date(startTime).toISOString() : "";
      const result = activity
        ? await updateActivity(tripId, activity.id, {
            name,
            description,
            locationName,
            startTime: normalizedStartTime,
            cost: cost === "" ? null : Number(cost),
            currency: currency || "NZD",
          })
        : await createActivity(tripId, dayId, {
            name,
            description: description || undefined,
            locationName: locationName || undefined,
            startTime: normalizedStartTime || undefined,
            cost: cost === "" ? undefined : Number(cost),
            currency: currency || "NZD",
          });

      if (!result.ok) {
        setError(result.error);
        return;
      }

      if (isEditing) {
        router.refresh();
        onSaved?.();
        return;
      }

      setName("");
      setDescription("");
      setLocationName("");
      setStartTime("");
      setCost("");
      setCurrency("NZD");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save activity");
    } finally {
      setPending(false);
    }
  }

  return (
    <form
      onSubmit={onSubmit}
      className={
        isEditing
          ? "flex flex-col gap-2 rounded-lg border bg-muted/20 p-3 print:hidden"
          : "flex flex-col gap-2 rounded-lg border border-dashed p-3 print:hidden"
      }
    >
      {!isEditing && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-muted-foreground">Need inspiration?</span>
          {ACTIVITY_IDEAS.map((idea) => (
            <button
              key={idea}
              type="button"
              onClick={() => setName(idea)}
              className="rounded-full border px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:border-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300"
            >
              {idea}
            </button>
          ))}
        </div>
      )}
      <Input
        required
        placeholder="Activity name (e.g. Cathedral Cove walk)"
        value={name}
        onChange={(e) => setName(e.target.value)}
      />
      <RichTextEditor
        value={description}
        onChange={setDescription}
        placeholder="Description, notes, or booking links (optional)"
      />
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <Input
          placeholder="Place (geocoded automatically)"
          value={locationName}
          onChange={(e) => setLocationName(e.target.value)}
        />
        <Input
          type="datetime-local"
          value={startTime}
          onChange={(e) => setStartTime(e.target.value)}
          aria-label="Start time"
        />
        <div className="flex gap-2">
          <Input
            type="number"
            min="0"
            step="any"
            placeholder="Cost"
            value={cost}
            onChange={(e) => setCost(e.target.value)}
          />
          <Input
            className="w-24"
            maxLength={8}
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            aria-label="Currency"
          />
        </div>
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="flex items-center gap-2">
        <Button type="submit" size="sm" disabled={pending}>
          {pending ? (isEditing ? "Saving…" : "Adding…") : isEditing ? "Save changes" : "Add activity"}
        </Button>
        {isEditing && onCancel && (
          <Button type="button" variant="ghost" size="sm" disabled={pending} onClick={onCancel}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}
