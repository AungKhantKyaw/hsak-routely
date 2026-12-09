"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { addMemberByEmail, removeMember, updateMemberRole } from "@/server/actions/trips";
import type { MemberView } from "@/lib/trip-types";
import type { TripRole } from "@/lib/roles";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const ROLES: TripRole[] = ["owner", "editor", "viewer"];

export function MemberManager({
  tripId,
  members,
  currentUserId,
  isOwner,
  canInvite,
}: {
  tripId: string;
  members: MemberView[];
  currentUserId: string | null;
  isOwner: boolean;
  canInvite: boolean;
}) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<TripRole>("viewer");
  const [error, setError] = useState<string | null>(null);

  async function invite(form: React.FormEvent) {
    form.preventDefault();
    setError(null);
    const result = await addMemberByEmail(tripId, { email, role });
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setEmail("");
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-col gap-2">
        {members.map((member) => (
          <li key={member.id} className="flex items-center justify-between gap-2 text-sm">
            <span className="min-w-0">
              <span className="block truncate">{member.user.name ?? member.user.email}</span>
              <span className="block text-xs text-muted-foreground">{member.user.email}</span>
            </span>
            <span className="flex items-center gap-2">
              {isOwner ? (
                <select
                  aria-label={`Role for ${member.user.email}`}
                  value={member.role}
                  onChange={async (e) => {
                    const result = await updateMemberRole(tripId, {
                      memberId: member.id,
                      role: e.target.value as TripRole,
                    });
                    if (!result.ok) setError(result.error);
                    router.refresh();
                  }}
                  className="rounded-md border bg-transparent px-2 py-1 text-sm"
                >
                  {ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              ) : (
                <span className="rounded-full border px-2 py-0.5 text-xs capitalize">{member.role}</span>
              )}
              {(isOwner || member.user.id === currentUserId) && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={async () => {
                    const result = await removeMember(tripId, member.id);
                    if (!result.ok) setError(result.error);
                    else router.refresh();
                  }}
                >
                  {member.user.id === currentUserId ? "Leave" : "Remove"}
                </Button>
              )}
            </span>
          </li>
        ))}
      </ul>

      {canInvite && (
        <form onSubmit={invite} className="flex flex-wrap items-end gap-2">
          <label className="flex flex-col gap-1 text-sm">
            Invite by email
            <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="friend@example.com" />
          </label>
          <select
            aria-label="Invite role"
            value={role}
            onChange={(e) => setRole(e.target.value as TripRole)}
            className="h-8 rounded-md border bg-transparent px-2 text-sm"
          >
            {ROLES.filter((r) => r !== "owner" || isOwner).map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
          <Button type="submit" size="sm">
            Invite
          </Button>
        </form>
      )}

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
