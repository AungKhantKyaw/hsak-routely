"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CopyPlus } from "lucide-react";
import { duplicateTrip } from "@/server/actions/trips";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function DuplicateTripButton({
  tripId,
  className,
}: {
  tripId: string;
  className?: string;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDuplicate() {
    setError(null);
    setPending(true);
    const result = await duplicateTrip(tripId);
    if (!result.ok) {
      setError(result.error);
      setPending(false);
      return;
    }
    router.push(`/trips/${result.data.id}`);
    router.refresh();
  }

  return (
    <span className="flex flex-col items-end gap-1">
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={handleDuplicate}
        disabled={pending}
        className={cn("print:hidden", className)}
      >
        <CopyPlus className="size-4" aria-hidden />
        {pending ? "Duplicating…" : "Duplicate trip"}
      </Button>
      {error && (
        <span role="alert" className="text-xs text-destructive">
          {error}
        </span>
      )}
    </span>
  );
}
