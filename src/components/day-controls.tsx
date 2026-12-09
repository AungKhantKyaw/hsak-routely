"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { addDay, deleteDay } from "@/server/actions/trips";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function AddDayForm({ tripId }: { tripId: string }) {
  const router = useRouter();
  const [date, setDate] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(form: React.FormEvent) {
    form.preventDefault();
    setError(null);
    const result = await addDay(tripId, { date });
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setDate("");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="flex items-end gap-2">
      <label className="flex flex-col gap-1 text-sm">
        New day
        <Input type="date" required value={date} onChange={(e) => setDate(e.target.value)} />
      </label>
      <Button type="submit" size="sm">
        Add day
      </Button>
      {error && (
        <span role="alert" className="text-sm text-destructive">
          {error}
        </span>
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
