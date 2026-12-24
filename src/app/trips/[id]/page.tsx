import { Suspense } from "react";
import { notFound } from "next/navigation";
import { CalendarDays, CalendarRange, ListChecks, Plane, Wallet } from "lucide-react";
import { and, asc, desc, eq, gt } from "drizzle-orm";
import { db } from "@/db/index";
import * as schema from "@/db/schema";
import { checkTripPermission } from "@/lib/permissions";
import { hasRoleEnough } from "@/lib/roles";
import { formatTotalBudget } from "@/lib/budget";
import { plannedMessage, tripCountdown } from "@/lib/trip-dates";
import { fetchWeatherByDay } from "@/lib/weather";
import { TripMap } from "@/components/trip-map";
import { mapPoints } from "@/components/trip-summary";
import { TripDaysBoard } from "@/components/days-board";
import { AddDayForm } from "@/components/day-controls";
import { MemberManager } from "@/components/member-manager";
import { TripSettings } from "@/components/trip-settings";
import { EditTripForm } from "@/components/edit-trip-form";
import { InviteManager } from "@/components/invite-manager";
import { BookingsSection } from "@/components/bookings-section";
import { TripChatPanel } from "@/components/trip-chat-panel";
import { toActivityView } from "@/lib/trip-types";
import { PrintButton } from "@/components/print-button";
import { DuplicateTripButton } from "@/components/duplicate-trip-button";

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
      bookings: {
        orderBy: [asc(schema.bookings.startsAt), asc(schema.bookings.position), asc(schema.bookings.createdAt)],
      },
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
  const countdown = tripCountdown(trip.startDate, trip.endDate);
  const plannedDays = trip.days.filter((d) => d.activities.length > 0).length;
  const plannedPct = trip.days.length ? Math.round((plannedDays / trip.days.length) * 100) : 0;
  // Per-day weather from each day's first located activity (Open-Meteo, cached).
  const weatherByDay = await fetchWeatherByDay(trip.days);
  const bookingPoints = trip.bookings.flatMap((b) => {
    const lat = b.latitude ? Number(b.latitude) : NaN;
    const lon = b.longitude ? Number(b.longitude) : NaN;
    return Number.isFinite(lat) && Number.isFinite(lon)
      ? [{ lat, lon, label: b.locationName || b.title }]
      : [];
  });
  const allMapPoints = [...mapPoints(trip.days), ...bookingPoints];
  const activeInvites = isOwner
    ? await db.query.tripInvites.findMany({
        where: and(
          eq(schema.tripInvites.tripId, id),
          gt(schema.tripInvites.expiresAt, new Date()),
        ),
        orderBy: desc(schema.tripInvites.createdAt),
      })
    : [];
  // Remount the board when server data changes so its local drag state re-syncs.
  const boardFingerprint = trip.days
    .map((d) => `${d.id}:${d.activities.map((a) => `${a.id}:${a.name}:${a.cost ?? ""}`).join(",")}`)
    .join("|");
  // Prefill the add-day form with the day after the last planned day.
  const lastDayDate = trip.days.reduce<Date | null>(
    (max, d) => (!max || d.date > max ? d.date : max),
    null,
  );
  const baseDate = lastDayDate ?? trip.startDate ?? null;
  const nextDayDate = baseDate
    ? new Date(baseDate.getTime() + 86_400_000).toISOString().slice(0, 10)
    : null;

  return (
    <div className="flex flex-col gap-8">
      <header className="rounded-2xl bg-gradient-to-br from-emerald-600 via-teal-600 to-sky-700 p-6 text-white shadow-sm sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{trip.name}</h1>
          <div className="flex flex-wrap items-center gap-2">
            <DuplicateTripButton
              tripId={trip.id}
              className="border-white/40 bg-white/10 text-white hover:bg-white/20 hover:text-white"
            />
            <PrintButton className="border-white/40 bg-white/10 text-white hover:bg-white/20 hover:text-white" />
          </div>
        </div>
        <p className="mt-2 flex items-center gap-2 text-sm text-white/85">
          <CalendarDays className="size-4 shrink-0" aria-hidden />
          {trip.startDate
            ? trip.startDate.toLocaleDateString("en-NZ", {
                day: "numeric",
                month: "short",
                year: "numeric",
                timeZone: "UTC",
              })
            : "No start date"}
          {trip.endDate
            ? ` → ${trip.endDate.toLocaleDateString("en-NZ", {
                day: "numeric",
                month: "short",
                year: "numeric",
                timeZone: "UTC",
              })}`
            : ""}
        </p>
        {trip.description && <p className="mt-3 max-w-2xl text-white/85">{trip.description}</p>}
        <div className="mt-5 flex flex-wrap gap-2 text-sm">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 font-medium capitalize">
            {role}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 font-medium">
            <CalendarRange className="size-4" aria-hidden />
            {trip.days.length} {trip.days.length === 1 ? "day" : "days"}
          </span>
          {allActivities.length > 0 && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 font-medium">
              <ListChecks className="size-4" aria-hidden />
              {allActivities.length} {allActivities.length === 1 ? "activity" : "activities"}
            </span>
          )}
          {totalBudget && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 font-medium">
              <Wallet className="size-4" aria-hidden />
              Total budget: {totalBudget}
            </span>
          )}
          {countdown && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 font-medium">
              <Plane className="size-4" aria-hidden />
              {countdown.label}
            </span>
          )}
        </div>

        {trip.days.length > 0 &&
          (countdown?.kind === "completed" ? (
            <p className="mt-6 text-sm font-medium text-white/90">
              Trip complete — hope it was amazing! Duplicate this trip to plan the next one.
            </p>
          ) : (
            <div className="mt-6">
              <div className="flex items-center justify-between gap-4 text-xs">
                <span>{plannedMessage(plannedDays, trip.days.length)}</span>
                <span className="shrink-0 font-semibold">{plannedPct}% planned</span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/25">
                <div
                  className="h-full rounded-full bg-white transition-all"
                  style={{ width: `${plannedPct}%` }}
                />
              </div>
            </div>
          ))}
      </header>

      <TripMap points={allMapPoints} />

      {permission.allowed && (trip.bookings.length > 0 || canEdit) && (
        <section className="flex flex-col gap-3 rounded-xl border bg-card p-4 shadow-sm">
          <h2 className="font-semibold">Bookings</h2>
          <BookingsSection
            tripId={trip.id}
            canEdit={canEdit}
            bookings={trip.bookings.map((b) => ({
              id: b.id,
              kind: b.kind,
              title: b.title,
              provider: b.provider,
              confirmationCode: b.confirmationCode,
              startsAt: b.startsAt?.toISOString() ?? null,
              endsAt: b.endsAt?.toISOString() ?? null,
              locationName: b.locationName,
              cost: b.cost,
              currency: b.currency,
              notes: b.notes,
            }))}
          />
        </section>
      )}

      {trip.shareToken && <TripChatPanel shareToken={trip.shareToken} />}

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
              weather: weatherByDay.get(day.id) ?? null,
            }))}
          />
        )}

        {canEdit && (
          <AddDayForm
            key={nextDayDate ?? "none"}
            tripId={trip.id}
            defaultDate={nextDayDate ?? undefined}
          />
        )}
      </div>

      {canEdit && (
        <section className="flex flex-col gap-3 rounded-xl border bg-card p-4 shadow-sm print:hidden">
          <h2 className="font-semibold">Trip details</h2>
          <EditTripForm
            tripId={trip.id}
            name={trip.name}
            description={trip.description}
            startDate={trip.startDate?.toISOString().slice(0, 10) ?? null}
            endDate={trip.endDate?.toISOString().slice(0, 10) ?? null}
          />
        </section>
      )}

      {isOwner && (
        <section className="flex flex-col gap-3 rounded-xl border bg-card p-4 shadow-sm print:hidden">
          <h2 className="font-semibold">Invite links</h2>
          <InviteManager
            tripId={trip.id}
            tripName={trip.name}
            initialInvites={activeInvites.map((invite) => ({
              id: invite.id,
              role: invite.role,
              expiresAt: invite.expiresAt.toISOString(),
              createdAt: invite.createdAt.toISOString(),
            }))}
          />
        </section>
      )}

      {permission.allowed && (
        <section className="flex flex-col gap-3 rounded-xl border bg-card p-4 shadow-sm print:hidden">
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
        <section className="flex flex-col gap-3 rounded-xl border bg-card p-4 shadow-sm print:hidden">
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
