"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarPlus, Plus, Trash2 } from "lucide-react";
import { addDay, deleteDay } from "@/server/actions/trips";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/** Human-readable preview of the picked YYYY-MM-DD date, e.g. "Saturday, 2 May 2026". */
function formatDatePreview(date: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const parsed = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toLocaleDateString("en-NZ", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function AddDayForm({
  tripId,
  defaultDate,
}: {
  tripId: string;
  /** Prefilled date (YYYY-MM-DD) — typically the day after the last planned day. */
  defaultDate?: string;
}) {
  const router = useRouter();
  const [date, setDate] = useState(defaultDate ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const preview = formatDatePreview(date);

  async function onSubmit(form: React.FormEvent) {
    form.preventDefault();
    setError(null);
    setPending(true);
    const result = await addDay(tripId, { date });
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setDate("");
    router.refresh();
  }

  return (
    <form
      onSubmit={onSubmit}
      className="flex flex-col gap-3 rounded-2xl border border-dashed bg-muted/30 p-4 print:hidden sm:p-5"
    >
      <div>
        <h3 className="flex items-center gap-2 font-semibold">
          <CalendarPlus className="size-5 text-emerald-600 dark:text-emerald-400" aria-hidden />
          Add a day to this trip
        </h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Pick a date to extend the itinerary — you can drag activities onto the new day
          afterwards.
        </p>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <label htmlFor="add-day-date" className="flex flex-col gap-1 text-sm font-medium sm:w-56">
          Day date
          <Input
            id="add-day-date"
            type="date"
            required
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </label>
        <Button type="submit" disabled={!date || pending} className="w-full sm:w-auto">
          {pending ? (
            "Adding…"
          ) : (
            <>
              <Plus className="size-4" aria-hidden />
              Add day
            </>
          )}
        </Button>
      </div>

      {preview && (
        <p className="text-sm text-muted-foreground">
          Selected: <span className="font-medium text-foreground">{preview}</span>
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </form>
  );
}

export function DeleteDayButton({ tripId, dayId }: { tripId: string; dayId: string }) {
  const router = useRouter();
  return (
    <Button
      variant="ghost"
      size="icon-sm"
      className="print:hidden"
      aria-label="Delete day"
      onClick={async () => {
        if (!window.confirm("Delete this day and all its activities?")) return;
        const result = await deleteDay(tripId, dayId);
        if (result.ok) router.refresh();
      }}
    >
      <Trash2 className="size-4" />
    </Button>
  );
}
