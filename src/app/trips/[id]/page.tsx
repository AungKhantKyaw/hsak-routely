import { Suspense } from "react";
import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db/index";
import * as schema from "@/db/schema";
import { checkTripPermission } from "@/lib/permissions";
import { hasRoleEnough } from "@/lib/roles";
import { formatTotalBudget } from "@/lib/budget";
import { TripMap } from "@/components/trip-map";
import { mapPoints } from "@/components/trip-summary";
import { TripDaysBoard } from "@/components/days-board";
import { AddDayForm } from "@/components/day-controls";
import { MemberManager } from "@/components/member-manager";
import { TripSettings } from "@/components/trip-settings";
import { toActivityView } from "@/lib/trip-types";

export default function TripPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p className="py-16 text-center text-muted-foreground">Loading trip…</p>}>
      <TripContent params={params} />
    </Suspense>
  );
}

async function TripContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const trip = await db.query.trips.findFirst({
    where: eq(schema.trips.id, id),
    with: {
      members: { with: { user: true } },
      days: {
        orderBy: [asc(schema.days.position), asc(schema.days.date)],
        with: { activities: { orderBy: [asc(schema.activities.position)] } },
      },
    },
  });
  if (!trip) notFound();

  const permission = await checkTripPermission(id, "viewer");
  const role = permission.allowed ? permission.role : trip.isPublic ? "viewer" : null;
  if (!role) notFound();

  const canEdit = hasRoleEnough(role, "editor");
  const isOwner = role === "owner";
  const allActivities = trip.days.flatMap((d) => d.activities);
  const totalBudget = formatTotalBudget(allActivities);
  // Remount the board when server data changes so its local drag state re-syncs.
  const boardFingerprint = trip.days
    .map((d) => `${d.id}:${d.activities.map((a) => `${a.id}:${a.name}:${a.cost ?? ""}`).join(",")}`)
    .join("|");

  return (
    <div className="flex flex-col gap-8">
      <header>
        <h1 className="text-3xl font-semibold">{trip.name}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {trip.startDate ? trip.startDate.toISOString().slice(0, 10) : "No start date"}
          {trip.endDate ? ` → ${trip.endDate.toISOString().slice(0, 10)}` : ""}
          {" · "}
          <span className="capitalize">{role}</span>
          {totalBudget ? ` · Total budget: ${totalBudget}` : ""}
        </p>
        {trip.description && <p className="mt-2">{trip.description}</p>}
      </header>

      <TripMap points={mapPoints(trip.days)} />

      <div className="flex flex-col gap-6">
        {trip.days.length === 0 ? (
          <p className="rounded-xl border border-dashed p-6 text-center text-muted-foreground">
            No days yet — add your first day below.
          </p>
        ) : (
          <TripDaysBoard
            key={boardFingerprint}
            tripId={trip.id}
            canEdit={canEdit}
            days={trip.days.map((day) => ({
              id: day.id,
              dateLabel: day.date.toISOString().slice(0, 10),
              activities: day.activities.map(toActivityView),
            }))}
          />
        )}

        {canEdit && <AddDayForm tripId={trip.id} />}
      </div>

      {permission.allowed && (
        <section className="flex flex-col gap-3 rounded-xl border p-4">
          <h2 className="font-semibold">People on this trip</h2>
          <MemberManager
            tripId={trip.id}
            members={trip.members.map((m) => ({
              id: m.id,
              role: m.role,
              user: { id: m.user.id, email: m.user.email, name: m.user.name },
            }))}
            currentUserId={permission.user?.id ?? null}
            isOwner={isOwner}
            canInvite={canEdit}
          />
        </section>
      )}

      {permission.allowed && (
        <section className="flex flex-col gap-3 rounded-xl border p-4">
          <h2 className="font-semibold">Sharing &amp; settings</h2>
          <TripSettings
            tripId={trip.id}
            shareToken={trip.shareToken}
            isPublic={trip.isPublic}
            isOwner={isOwner}
          />
        </section>
      )}
    </div>
  );
}
