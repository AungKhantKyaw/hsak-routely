"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { deleteTrip, regenerateShareToken, updateTrip } from "@/server/actions/trips";
import { Button } from "@/components/ui/button";

export function TripSettings({
  tripId,
  shareToken,
  isPublic,
  isOwner,
}: {
  tripId: string;
  shareToken: string | null;
  isPublic: boolean;
  isOwner: boolean;
}) {
  const router = useRouter();
  const [token, setToken] = useState(shareToken);
  const [publicTrip, setPublicTrip] = useState(isPublic);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const shareUrl = token ? `/s/${token}` : null;

  async function copyLink() {
    if (!token) return;
    await navigator.clipboard.writeText(`${window.location.origin}/s/${token}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function regenerate() {
    setError(null);
    const result = await regenerateShareToken(tripId);
    if (!result.ok) setError(result.error);
    else setToken(result.data.shareToken);
    router.refresh();
  }

  async function togglePublic(next: boolean) {
    setError(null);
    const result = await updateTrip(tripId, { isPublic: next });
    if (!result.ok) setError(result.error);
    else setPublicTrip(next);
    router.refresh();
  }

  async function remove() {
    if (!window.confirm("Delete this entire trip? This cannot be undone.")) return;
    const result = await deleteTrip(tripId);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    router.push("/");
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-3 text-sm">
      <label className="flex items-center gap-2">
        <input
          type="checkbox"
          className="size-4"
          checked={publicTrip}
          disabled={!isOwner}
          onChange={(e) => togglePublic(e.target.checked)}
        />
        Public trip — anyone with the share link can view (read-only)
      </label>

      {shareUrl && (
        <div className="flex flex-wrap items-center gap-2">
          <code className="max-w-full truncate rounded bg-muted px-2 py-1 text-xs">{shareUrl}</code>
          <Button variant="outline" size="sm" onClick={copyLink}>
            {copied ? "Copied!" : "Copy link"}
          </Button>
          {isOwner && (
            <Button variant="outline" size="sm" onClick={regenerate}>
              New link
            </Button>
          )}
        </div>
      )}

      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}

      {isOwner && (
        <div>
          <Button variant="destructive" size="sm" onClick={remove}>
            Delete trip
          </Button>
        </div>
      )}
    </div>
  );
}
