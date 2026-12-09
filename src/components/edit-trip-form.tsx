"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, Pencil } from "lucide-react";
import { updateTrip } from "@/server/actions/trips";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

function formatDateLabel(iso: string): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-NZ", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function EditTripForm({
  tripId,
  name: initialName,
  description: initialDescription,
  startDate: initialStart,
  endDate: initialEnd,
}: {
  tripId: string;
  name: string;
  description: string | null;
  startDate: string | null;
  endDate: string | null;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(initialName);
  const [description, setDescription] = useState(initialDescription ?? "");
  const [startDate, setStartDate] = useState(initialStart ?? "");
  const [endDate, setEndDate] = useState(initialEnd ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  function openEditor() {
    setName(initialName);
    setDescription(initialDescription ?? "");
    setStartDate(initialStart ?? "");
    setEndDate(initialEnd ?? "");
    setError(null);
    setEditing(true);
  }

  async function onSubmit(form: React.FormEvent) {
    form.preventDefault();
    setError(null);
    if (startDate && endDate && endDate < startDate) {
      setError("End date must be on or after the start date");
      return;
    }
    setPending(true);
    const result = await updateTrip(tripId, {
      name: name.trim(),
      description: description.trim() || undefined,
      startDate: startDate || null,
      endDate: endDate || null,
    });
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setEditing(false);
    router.refresh();
  }

  if (!editing) {
    const dateParts = [
      initialStart ? formatDateLabel(initialStart) : null,
      initialEnd ? formatDateLabel(initialEnd) : null,
    ].filter(Boolean);
    return (
      <div className="flex flex-col gap-2 text-sm">
        <p className="font-medium">{initialName}</p>
        <p className="flex items-center gap-1.5 text-muted-foreground">
          <CalendarDays className="size-4 shrink-0" aria-hidden />
          {dateParts.length > 0 ? dateParts.join(" → ") : "No dates set yet"}
        </p>
        {initialDescription && <p className="text-muted-foreground">{initialDescription}</p>}
        <div>
          <Button type="button" variant="outline" size="sm" onClick={openEditor}>
            <Pencil className="size-3.5" aria-hidden />
            Edit trip details
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        Trip name
        <Input
          required
          maxLength={100}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Summer in Japan"
        />
      </label>
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        Description (optional)
        <textarea
          rows={3}
          maxLength={2000}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="What is this trip about?"
          className="w-full rounded-lg border border-input bg-transparent px-2.5 py-1.5 text-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-emerald-500 focus-visible:ring-3 focus-visible:ring-emerald-500/30"
        />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Start date
          <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          End date
          <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
        </label>
      </div>
      <p className="text-xs text-muted-foreground">Leave a date empty to remove it.</p>

      {error && (
        <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}

      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={pending || !name.trim()}>
          {pending ? "Saving…" : "Save changes"}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={pending}
          onClick={() => setEditing(false)}
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}
