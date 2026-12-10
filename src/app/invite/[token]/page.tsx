import { Suspense } from "react";
import Link from "next/link";
import { and, eq } from "drizzle-orm";
import { CalendarDays, TriangleAlert } from "lucide-react";
import { db } from "@/db/index";
import * as schema from "@/db/schema";
import { getCurrentUser } from "@/lib/permissions";
import { hasRoleEnough } from "@/lib/roles";
import { hashInviteToken, isInviteExpired, isValidInviteToken } from "@/lib/invites";
import { buttonVariants } from "@/components/ui/button";
import { LogoMark } from "@/components/logo-mark";
import { AcceptInviteButton } from "@/components/accept-invite-button";
import { cn } from "@/lib/utils";

export default function InvitePage({ params }: { params: Promise<{ token: string }> }) {
  return (
    <Suspense fallback={<p className="py-16 text-center text-muted-foreground">Loading invite…</p>}>
      <InviteContent params={params} />
    </Suspense>
  );
}

function formatDateLabel(iso: string): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-NZ", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

const emeraldButton = "bg-emerald-600 font-semibold text-white hover:bg-emerald-700";

function InvalidInvite({ title, message }: { title: string; message: string }) {
  return (
    <div className="flex justify-center py-10 sm:py-14">
      <div className="w-full max-w-md rounded-3xl border bg-card p-6 text-center shadow-xl sm:p-8">
        <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
          <TriangleAlert className="size-6" aria-hidden />
        </span>
        <h1 className="mt-4 text-xl font-bold">{title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{message}</p>
        <Link href="/" className={cn(buttonVariants({ className: emeraldButton }), "mt-6 inline-flex")}>
          Go to Routely home
        </Link>
      </div>
    </div>
  );
}

async function InviteContent({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;

  if (!isValidInviteToken(token)) {
    return (
      <InvalidInvite
        title="This invite link is invalid"
        message="Check that you copied the full link from your friend, then try opening it again."
      />
    );
  }

  const invite = await db.query.tripInvites.findFirst({
    where: eq(schema.tripInvites.tokenHash, hashInviteToken(token)),
    with: { trip: true },
  });

  if (!invite) {
    return (
      <InvalidInvite
        title="This invite link is invalid"
        message="This link doesn't match any invite. Ask the trip owner to send you a fresh link."
      />
    );
  }
  if (isInviteExpired(invite.expiresAt)) {
    return (
      <InvalidInvite
        title="This invite link has expired"
        message="Invite links only last a limited time. Ask the trip owner to send you a new one."
      />
    );
  }

  const trip = invite.trip;
  const user = await getCurrentUser();
  const membership = user
    ? await db.query.tripMembers.findFirst({
        where: and(
          eq(schema.tripMembers.tripId, trip.id),
          eq(schema.tripMembers.userId, user.id),
        ),
      })
    : null;
  const alreadySufficient = membership ? hasRoleEnough(membership.role, invite.role) : false;

  const dateParts = [
    trip.startDate ? formatDateLabel(trip.startDate.toISOString().slice(0, 10)) : null,
    trip.endDate ? formatDateLabel(trip.endDate.toISOString().slice(0, 10)) : null,
  ].filter(Boolean);
  const nextPath = encodeURIComponent(`/invite/${token}`);

  return (
    <div className="flex justify-center py-10 sm:py-14">
      <div className="w-full max-w-md rounded-3xl border bg-card p-6 text-center shadow-xl sm:p-8">
        <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm">
          <LogoMark className="size-9 text-white" />
        </span>

        <p className="mt-5 text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
          You&apos;re invited
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight">{trip.name}</h1>
        {dateParts.length > 0 && (
          <p className="mt-2 flex items-center justify-center gap-1.5 text-sm text-muted-foreground">
            <CalendarDays className="size-4" aria-hidden />
            {dateParts.join(" → ")}
          </p>
        )}
        {trip.description && (
          <p className="mt-3 text-sm text-muted-foreground">{trip.description}</p>
        )}
        <p className="mt-4 inline-block rounded-full bg-emerald-500/10 px-3 py-1 text-sm font-semibold capitalize text-emerald-700 dark:text-emerald-400">
          You&apos;ll join as {invite.role}
        </p>

        <div className="mt-6">
          {!user ? (
            <div className="flex flex-col gap-3">
              <p className="text-sm text-muted-foreground">
                Create a free account or log in to accept — it only takes a minute.
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                <Link
                  href={`/sign-up?next=${nextPath}`}
                  className={cn(buttonVariants({ className: emeraldButton }))}
                >
                  Sign up to accept
                </Link>
                <Link
                  href={`/login?next=${nextPath}`}
                  className={cn(buttonVariants({ variant: "outline" }))}
                >
                  Log in
                </Link>
              </div>
            </div>
          ) : alreadySufficient ? (
            <div className="flex flex-col gap-3">
              <p className="text-sm text-muted-foreground">
                You&apos;re already on this trip
                {membership && membership.role !== invite.role
                  ? ` as ${membership.role}`
                  : ""}
                .
              </p>
              <Link
                href={`/trips/${trip.id}`}
                className={cn(buttonVariants({ className: emeraldButton }), "inline-flex")}
              >
                Open trip
              </Link>
            </div>
          ) : (
            <AcceptInviteButton
              token={token}
              label={
                membership
                  ? `Accept & upgrade to ${invite.role}`
                  : "Accept invite & join trip"
              }
            />
          )}
        </div>

        <p className="mt-6 text-xs text-muted-foreground">
          Link expires {formatDateLabel(invite.expiresAt.toISOString().slice(0, 10))}
        </p>
      </div>
    </div>
  );
}
