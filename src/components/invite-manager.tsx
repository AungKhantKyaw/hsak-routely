"use client";

import { useState } from "react";
import { Check, Copy, Link2, MessageCircle, UserPlus } from "lucide-react";
import { createTripInvite, revokeTripInvite } from "@/server/actions/trips";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type InviteView = {
  id: string;
  role: string;
  expiresAt: string;
  createdAt: string;
};

type InviteRole = "editor" | "viewer";

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-NZ", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function InviteManager({
  tripId,
  tripName,
  initialInvites,
}: {
  tripId: string;
  tripName: string;
  initialInvites: InviteView[];
}) {
  const [invites, setInvites] = useState(initialInvites);
  const [role, setRole] = useState<InviteRole>("viewer");
  const [expiresInDays, setExpiresInDays] = useState("7");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [lastLink, setLastLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  async function createInvite(form: React.FormEvent) {
    form.preventDefault();
    setError(null);
    setPending(true);
    const result = await createTripInvite(tripId, {
      role,
      expiresInDays: Number(expiresInDays),
    });
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setLastLink(`${window.location.origin}/invite/${result.data.token}`);
    setCopied(false);
    setInvites((prev) => [
      {
        id: result.data.id,
        role,
        expiresAt: result.data.expiresAt,
        createdAt: new Date().toISOString(),
      },
      ...prev,
    ]);
  }

  async function copyLink() {
    if (!lastLink) return;
    await navigator.clipboard.writeText(lastLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function revoke(id: string) {
    setError(null);
    const result = await revokeTripInvite(tripId, id);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setInvites((prev) => prev.filter((invite) => invite.id !== id));
  }

  const whatsappHref = lastLink
    ? `https://wa.me/?text=${encodeURIComponent(
        `Join my trip "${tripName}" on Routely: ${lastLink}`,
      )}`
    : null;

  const selectClassName = "h-9 rounded-md border bg-transparent px-2 text-sm";

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">
        Create a link and send it over WhatsApp, Messenger or anywhere else. Anyone signed in who
        opens it joins with the chosen role. Links expire automatically and can be revoked.
      </p>

      <form onSubmit={createInvite} className="flex flex-wrap items-end gap-2">
        <label className="flex flex-col gap-1 text-sm font-medium">
          Role
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as InviteRole)}
            className={selectClassName}
            aria-label="Invite role"
          >
            <option value="viewer">Viewer (can look, not edit)</option>
            <option value="editor">Editor (can plan together)</option>
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium">
          Expires after
          <select
            value={expiresInDays}
            onChange={(e) => setExpiresInDays(e.target.value)}
            className={selectClassName}
            aria-label="Invite expiry"
          >
            <option value="1">1 day</option>
            <option value="7">7 days</option>
            <option value="30">30 days</option>
          </select>
        </label>
        <Button type="submit" size="sm" disabled={pending}>
          <UserPlus className="size-4" aria-hidden />
          {pending ? "Creating…" : "Create invite link"}
        </Button>
      </form>

      {lastLink && (
        <div className="flex flex-col gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3">
          <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
            Invite link created — copy it now, it won&apos;t be shown again:
          </p>
          <code className="break-all text-xs">{lastLink}</code>
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" onClick={copyLink}>
              {copied ? (
                <>
                  <Check className="size-4" aria-hidden /> Copied!
                </>
              ) : (
                <>
                  <Copy className="size-4" aria-hidden /> Copy link
                </>
              )}
            </Button>
            {whatsappHref && (
              <a
                href={whatsappHref}
                target="_blank"
                rel="noreferrer"
                className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
              >
                <MessageCircle className="size-4" aria-hidden />
                Send via WhatsApp
              </a>
            )}
          </div>
        </div>
      )}

      {error && (
        <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}

      {invites.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {invites.map((invite) => (
            <li key={invite.id} className="flex items-center justify-between gap-2 text-sm">
              <span className="flex min-w-0 items-center gap-2">
                <Link2 className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                <span className="capitalize">{invite.role} invite</span>
                <span className="text-muted-foreground">
                  expires {formatDate(invite.expiresAt)}
                </span>
              </span>
              <Button variant="ghost" size="sm" onClick={() => revoke(invite.id)}>
                Revoke
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">No active invite links.</p>
      )}
    </div>
  );
}
