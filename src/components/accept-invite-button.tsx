"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { acceptTripInvite } from "@/server/actions/trips";
import { Button } from "@/components/ui/button";

export function AcceptInviteButton({ token, label }: { token: string; label: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function accept() {
    setError(null);
    setPending(true);
    const result = await acceptTripInvite({ token });
    if (!result.ok) {
      setError(result.error);
      setPending(false);
      return;
    }
    router.push(`/trips/${result.data.tripId}`);
    router.refresh();
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <Button
        type="button"
        disabled={pending}
        onClick={accept}
        className="h-11 bg-emerald-600 px-6 font-semibold text-white shadow-sm hover:bg-emerald-700"
      >
        {pending ? "Joining…" : label}
      </Button>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
