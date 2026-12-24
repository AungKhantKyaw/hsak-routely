"use server";

import { revalidatePath } from "next/cache";
import { and, asc, count, desc, eq, inArray } from "drizzle-orm";
import type { z } from "zod";
import { db } from "@/db/index";
import * as schema from "@/db/schema";
import { getCurrentUser, requireTripPermission } from "@/lib/permissions";
import { geocodePlace } from "@/lib/geocode";
import { generateInviteToken, hashInviteToken, isInviteExpired } from "@/lib/invites";
import { hasRoleEnough } from "@/lib/roles";
import { addOneYear } from "@/lib/trip-dates";
import { sanitizeRichHtml } from "@/lib/sanitize-html";
import {
  acceptTripInviteSchema,
  addTripMemberByEmailSchema,
  createActivitySchema,
  createBookingSchema,
  createTripInviteSchema,
  createDaySchema,
  createTripSchema,
  reorderActivitiesAcrossDaysSchema,
  reorderItemsSchema,
  updateActivitySchema,
  updateBookingSchema,
  updateTripMemberRoleSchema,
  updateTripSchema,
} from "@/lib/validators";

export type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string };

function fail(error: string): { ok: false; error: string } {
  return { ok: false, error };
}

/** Parse input, throwing the first Zod issue message (caught by `run`). */
function parse<T>(s: z.ZodType<T>, input: unknown): T {
  const result = s.safeParse(input);
  if (!result.success) throw new Error(result.error.issues[0]?.message ?? "Invalid input");
  return result.data;
}

/** Wrap an action body so thrown permission/validation errors become { ok: false }. */
async function run<T>(body: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return { ok: true, data: await body() };
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Something went wrong");
  }
}

function toDate(dateStr?: string): Date | null {
  if (!dateStr) return null;
  const d = new Date(`${dateStr}T00:00:00.000Z`);
  return Number.isNaN(d.getTime()) ? null : d;
}

function toDateTime(value?: string): Date | null {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** A trip must never be left without an owner (demoting/removing the last one). */
async function assertLastOwnerRemains(tripId: string, memberId: string, nextRole?: string) {
  const member = await db.query.tripMembers.findFirst({
    where: and(eq(schema.tripMembers.id, memberId), eq(schema.tripMembers.tripId, tripId)),
  });
  if (!member) throw new Error("Member not found");
  if (member.role !== "owner" || nextRole === "owner") return;
  const owners = await db
    .select({ value: count() })
    .from(schema.tripMembers)
    .where(and(eq(schema.tripMembers.tripId, tripId), eq(schema.tripMembers.role, "owner")));
  if ((owners[0]?.value ?? 0) <= 1) throw new Error("A trip must keep at least one owner");
}

// ---------------------------------------------------------------------------
// Trips
// ---------------------------------------------------------------------------

export async function listMyTrips(): Promise<ActionResult<Array<{ trip: schema.Trip; role: string }>>> {
  return run(async () => {
    const user = await getCurrentUser();
    if (!user) throw new Error("Not authenticated");
    return db
      .select({ trip: schema.trips, role: schema.tripMembers.role })
      .from(schema.trips)
      .innerJoin(schema.tripMembers, eq(schema.tripMembers.tripId, schema.trips.id))
      .where(eq(schema.tripMembers.userId, user.id))
      .orderBy(desc(schema.trips.createdAt));
  });
}

export async function createTrip(input: unknown): Promise<ActionResult<{ id: string }>> {
  return run(async () => {
    const v = parse(createTripSchema, input);
    const user = await getCurrentUser();
    if (!user) throw new Error("Not authenticated");
    const trip = await db.transaction(async (tx) => {
      const [inserted] = await tx
        .insert(schema.trips)
        .values({
          name: v.name,
          description: v.description || null,
          startDate: toDate(v.startDate),
          endDate: toDate(v.endDate),
          isPublic: v.isPublic,
          shareToken: crypto.randomUUID(),
        })
        .returning();
      await tx.insert(schema.tripMembers).values({ tripId: inserted.id, userId: user.id, role: "owner" });
      return inserted;
    });
    revalidatePath("/");
    return { id: trip.id };
  });
}

export async function updateTrip(tripId: string, input: unknown): Promise<ActionResult<{ id: string }>> {
  return run(async () => {
    const v = parse(updateTripSchema, input);
    await requireTripPermission(tripId, "editor");
    await db
      .update(schema.trips)
      .set({
        name: v.name,
        description: v.description ?? null,
        startDate:
          v.startDate === undefined ? undefined : v.startDate === null ? null : toDate(v.startDate),
        endDate:
          v.endDate === undefined ? undefined : v.endDate === null ? null : toDate(v.endDate),
        isPublic: v.isPublic,
        updatedAt: new Date(),
      })
      .where(eq(schema.trips.id, tripId));
    revalidatePath(`/trips/${tripId}`);
    return { id: tripId };
  });
}

export async function duplicateTrip(tripId: string): Promise<ActionResult<{ id: string }>> {
  return run(async () => {
    const { user } = await requireTripPermission(tripId, "viewer");
    const original = await db.query.trips.findFirst({
      where: eq(schema.trips.id, tripId),
      with: {
        days: {
          orderBy: [asc(schema.days.position), asc(schema.days.date)],
          with: { activities: { orderBy: [asc(schema.activities.position)] } },
        },
      },
    });
    if (!original) throw new Error("Trip not found");

    const copyName = `${original.name} (copy)`.slice(0, 100);
    const newTripId = await db.transaction(async (tx) => {
      const [trip] = await tx
        .insert(schema.trips)
        .values({
          name: copyName,
          description: original.description,
          startDate: original.startDate ? addOneYear(original.startDate) : null,
          endDate: original.endDate ? addOneYear(original.endDate) : null,
          isPublic: false,
          shareToken: crypto.randomUUID(),
        })
        .returning();
      if (!trip) throw new Error("Failed to duplicate trip");

      await tx.insert(schema.tripMembers).values({ tripId: trip.id, userId: user.id, role: "owner" });

      for (const day of original.days) {
        const [newDay] = await tx
          .insert(schema.days)
          .values({ tripId: trip.id, date: addOneYear(day.date), position: day.position })
          .returning();
        if (!newDay) throw new Error("Failed to duplicate day");

        if (day.activities.length > 0) {
          await tx.insert(schema.activities).values(
            day.activities.map((activity) => ({
              dayId: newDay.id,
              name: activity.name,
              description: activity.description,
              locationName: activity.locationName,
              latitude: activity.latitude,
              longitude: activity.longitude,
              startTime: activity.startTime ? addOneYear(activity.startTime) : null,
              endTime: activity.endTime ? addOneYear(activity.endTime) : null,
              cost: activity.cost,
              currency: activity.currency,
              position: activity.position,
            })),
          );
        }
      }

      return trip.id;
    });

    revalidatePath("/");
    return { id: newTripId };
  });
}

export async function deleteTrip(tripId: string): Promise<ActionResult<{ id: string }>> {
  return run(async () => {
    await requireTripPermission(tripId, "owner");
    await db.delete(schema.trips).where(eq(schema.trips.id, tripId));
    revalidatePath("/");
    return { id: tripId };
  });
}

export async function regenerateShareToken(tripId: string): Promise<ActionResult<{ shareToken: string }>> {
  return run(async () => {
    await requireTripPermission(tripId, "owner");
    const shareToken = crypto.randomUUID();
    await db.update(schema.trips).set({ shareToken, updatedAt: new Date() }).where(eq(schema.trips.id, tripId));
    revalidatePath(`/trips/${tripId}`);
    return { shareToken };
  });
}

// ---------------------------------------------------------------------------
// Members
// ---------------------------------------------------------------------------

export async function addMemberByEmail(
  tripId: string,
  input: unknown,
): Promise<ActionResult<{ memberId: string }>> {
  return run(async () => {
    const v = parse(addTripMemberByEmailSchema, input);
    await requireTripPermission(tripId, v.role === "owner" ? "owner" : "editor");
    const invited = await db.query.users.findFirst({
      where: eq(schema.users.email, v.email.toLowerCase()),
    });
    if (!invited) throw new Error("No account with that email yet — ask them to sign up first");
    const [member] = await db
      .insert(schema.tripMembers)
      .values({ tripId, userId: invited.id, role: v.role })
      .onConflictDoNothing()
      .returning();
    if (!member) throw new Error("That user is already on this trip");
    revalidatePath(`/trips/${tripId}`);
    return { memberId: member.id };
  });
}

export async function updateMemberRole(
  tripId: string,
  input: unknown,
): Promise<ActionResult<{ memberId: string }>> {
  return run(async () => {
    const v = parse(updateTripMemberRoleSchema, input);
    await requireTripPermission(tripId, "owner");
    await assertLastOwnerRemains(tripId, v.memberId, v.role);
    await db
      .update(schema.tripMembers)
      .set({ role: v.role })
      .where(and(eq(schema.tripMembers.id, v.memberId), eq(schema.tripMembers.tripId, tripId)));
    revalidatePath(`/trips/${tripId}`);
    return { memberId: v.memberId };
  });
}

export async function removeMember(tripId: string, memberId: string): Promise<ActionResult<{ memberId: string }>> {
  return run(async () => {
    const { user, role } = await requireTripPermission(tripId, "viewer");
    const member = await db.query.tripMembers.findFirst({
      where: and(eq(schema.tripMembers.id, memberId), eq(schema.tripMembers.tripId, tripId)),
    });
    if (!member) throw new Error("Member not found");
    const isSelf = member.userId === user.id;
    if (role !== "owner" && !isSelf) throw new Error("Only an owner can remove other members");
    await assertLastOwnerRemains(tripId, memberId);
    await db.delete(schema.tripMembers).where(eq(schema.tripMembers.id, memberId));
    revalidatePath(`/trips/${tripId}`);
    return { memberId };
  });
}

// ---------------------------------------------------------------------------
// Bookings (flights, hotels, etc. — members only, never on public share pages)
// ---------------------------------------------------------------------------

async function assertBookingInTrip(tripId: string, bookingId: string) {
  const booking = await db.query.bookings.findFirst({
    where: and(eq(schema.bookings.id, bookingId), eq(schema.bookings.tripId, tripId)),
  });
  if (!booking) throw new Error("Booking not found on this trip");
  return booking;
}

async function geocodeBookingLocation(locationName?: string) {
  if (!locationName) return { latitude: null, longitude: null };
  const place = await geocodePlace(locationName);
  return place
    ? { latitude: String(place.lat), longitude: String(place.lon) }
    : { latitude: null, longitude: null };
}

export async function createBooking(
  tripId: string,
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  return run(async () => {
    const v = parse(createBookingSchema, input);
    await requireTripPermission(tripId, "editor");
    const coords = await geocodeBookingLocation(v.locationName);
    const last = await db
      .select({ position: schema.bookings.position })
      .from(schema.bookings)
      .where(eq(schema.bookings.tripId, tripId))
      .orderBy(desc(schema.bookings.position))
      .limit(1);
    const [booking] = await db
      .insert(schema.bookings)
      .values({
        tripId,
        kind: v.kind,
        title: v.title,
        provider: v.provider || null,
        confirmationCode: v.confirmationCode || null,
        startsAt: toDateTime(v.startsAt),
        endsAt: toDateTime(v.endsAt),
        locationName: v.locationName || null,
        latitude: coords.latitude,
        longitude: coords.longitude,
        cost: v.cost != null ? String(v.cost) : null,
        currency: v.currency,
        notes: v.notes ? sanitizeRichHtml(v.notes) || null : null,
        position: (last[0]?.position ?? -1) + 1,
      })
      .returning();
    if (!booking) throw new Error("Failed to create booking");
    revalidatePath(`/trips/${tripId}`);
    return { id: booking.id };
  });
}

export async function updateBooking(
  tripId: string,
  bookingId: string,
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  return run(async () => {
    const v = parse(updateBookingSchema, input);
    await requireTripPermission(tripId, "editor");
    await assertBookingInTrip(tripId, bookingId);
    const coords = v.locationName
      ? await geocodeBookingLocation(v.locationName)
      : { latitude: undefined, longitude: undefined };
    await db
      .update(schema.bookings)
      .set({
        kind: v.kind,
        title: v.title,
        provider: v.provider,
        confirmationCode: v.confirmationCode,
        startsAt:
          v.startsAt === undefined ? undefined : v.startsAt === null ? null : toDateTime(v.startsAt),
        endsAt:
          v.endsAt === undefined ? undefined : v.endsAt === null ? null : toDateTime(v.endsAt),
        locationName: v.locationName,
        latitude: coords.latitude,
        longitude: coords.longitude,
        cost: v.cost === undefined ? undefined : v.cost === null ? null : String(v.cost),
        currency: v.currency,
        notes: v.notes === undefined ? undefined : sanitizeRichHtml(v.notes) || null,
        updatedAt: new Date(),
      })
      .where(eq(schema.bookings.id, bookingId));
    revalidatePath(`/trips/${tripId}`);
    return { id: bookingId };
  });
}

export async function deleteBooking(
  tripId: string,
  bookingId: string,
): Promise<ActionResult<{ id: string }>> {
  return run(async () => {
    await requireTripPermission(tripId, "editor");
    await assertBookingInTrip(tripId, bookingId);
    await db.delete(schema.bookings).where(eq(schema.bookings.id, bookingId));
    revalidatePath(`/trips/${tripId}`);
    return { id: bookingId };
  });
}

// ---------------------------------------------------------------------------
// Invite links (owner creates; anyone signed in may accept)
// ---------------------------------------------------------------------------

export async function createTripInvite(
  tripId: string,
  input: unknown,
): Promise<ActionResult<{ id: string; token: string; expiresAt: string }>> {
  return run(async () => {
    const v = parse(createTripInviteSchema, input);
    const { user } = await requireTripPermission(tripId, "owner");
    const token = generateInviteToken();
    const expiresAt = new Date(Date.now() + v.expiresInDays * 86_400_000);
    const [invite] = await db
      .insert(schema.tripInvites)
      .values({
        tripId,
        role: v.role,
        tokenHash: hashInviteToken(token),
        expiresAt,
        createdById: user.id,
      })
      .returning();
    if (!invite) throw new Error("Failed to create invite");
    revalidatePath(`/trips/${tripId}`);
    return { id: invite.id, token, expiresAt: expiresAt.toISOString() };
  });
}

export async function revokeTripInvite(
  tripId: string,
  inviteId: string,
): Promise<ActionResult<{ id: string }>> {
  return run(async () => {
    await requireTripPermission(tripId, "owner");
    await db
      .delete(schema.tripInvites)
      .where(and(eq(schema.tripInvites.id, inviteId), eq(schema.tripInvites.tripId, tripId)));
    revalidatePath(`/trips/${tripId}`);
    return { id: inviteId };
  });
}

export async function acceptTripInvite(
  input: unknown,
): Promise<ActionResult<{ tripId: string; role: string; alreadyMember: boolean }>> {
  return run(async () => {
    const { token } = parse(acceptTripInviteSchema, input);
    const user = await getCurrentUser();
    if (!user) throw new Error("Please log in or sign up to accept this invite");

    const invite = await db.query.tripInvites.findFirst({
      where: eq(schema.tripInvites.tokenHash, hashInviteToken(token)),
    });
    if (!invite) throw new Error("This invite link is invalid");
    if (isInviteExpired(invite.expiresAt)) throw new Error("This invite link has expired");

    const existing = await db.query.tripMembers.findFirst({
      where: and(
        eq(schema.tripMembers.tripId, invite.tripId),
        eq(schema.tripMembers.userId, user.id),
      ),
    });

    let effectiveRole: string = invite.role;
    let alreadyMember = false;
    if (!existing) {
      await db
        .insert(schema.tripMembers)
        .values({ tripId: invite.tripId, userId: user.id, role: invite.role })
        .onConflictDoNothing();
    } else if (hasRoleEnough(existing.role, invite.role)) {
      // Never downgrade an existing member via an invite.
      alreadyMember = true;
      effectiveRole = existing.role;
    } else {
      await db
        .update(schema.tripMembers)
        .set({ role: invite.role })
        .where(eq(schema.tripMembers.id, existing.id));
    }

    revalidatePath(`/trips/${invite.tripId}`);
    revalidatePath("/");
    return { tripId: invite.tripId, role: effectiveRole, alreadyMember };
  });
}

// ---------------------------------------------------------------------------
// Days & activities
// ---------------------------------------------------------------------------

export async function addDay(tripId: string, input: unknown): Promise<ActionResult<{ id: string }>> {
  return run(async () => {
    const v = parse(createDaySchema, input);
    await requireTripPermission(tripId, "editor");
    const last = await db
      .select({ position: schema.days.position })
      .from(schema.days)
      .where(eq(schema.days.tripId, tripId))
      .orderBy(desc(schema.days.position))
      .limit(1);
    const [day] = await db
      .insert(schema.days)
      .values({ tripId, date: toDate(v.date) as Date, position: (last[0]?.position ?? -1) + 1 })
      .returning();
    revalidatePath(`/trips/${tripId}`);
    return { id: day.id };
  });
}

export async function deleteDay(tripId: string, dayId: string): Promise<ActionResult<{ id: string }>> {
  return run(async () => {
    await requireTripPermission(tripId, "editor");
    await db.delete(schema.days).where(and(eq(schema.days.id, dayId), eq(schema.days.tripId, tripId)));
    revalidatePath(`/trips/${tripId}`);
    return { id: dayId };
  });
}

async function assertDayInTrip(tripId: string, dayId: string) {
  const day = await db.query.days.findFirst({
    where: and(eq(schema.days.id, dayId), eq(schema.days.tripId, tripId)),
  });
  if (!day) throw new Error("Day not found on this trip");
  return day;
}

export async function createActivity(
  tripId: string,
  dayId: string,
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  return run(async () => {
    const v = parse(createActivitySchema, input);
    await requireTripPermission(tripId, "editor");
    await assertDayInTrip(tripId, dayId);

    let latitude = v.latitude != null ? String(v.latitude) : null;
    let longitude = v.longitude != null ? String(v.longitude) : null;
    if (latitude == null && longitude == null && v.locationName) {
      const place = await geocodePlace(v.locationName);
      if (place) {
        latitude = String(place.lat);
        longitude = String(place.lon);
      }
    }

    const last = await db
      .select({ position: schema.activities.position })
      .from(schema.activities)
      .where(eq(schema.activities.dayId, dayId))
      .orderBy(desc(schema.activities.position))
      .limit(1);

    const [activity] = await db
      .insert(schema.activities)
      .values({
        dayId,
        name: v.name,
        description: sanitizeRichHtml(v.description) || null,
        locationName: v.locationName || null,
        latitude,
        longitude,
        startTime: toDateTime(v.startTime),
        endTime: toDateTime(v.endTime),
        cost: v.cost != null ? String(v.cost) : null,
        currency: v.currency,
        position: (last[0]?.position ?? -1) + 1,
      })
      .returning();
    revalidatePath(`/trips/${tripId}`);
    return { id: activity.id };
  });
}

export async function updateActivity(
  tripId: string,
  activityId: string,
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  return run(async () => {
    const v = parse(updateActivitySchema, input);
    await requireTripPermission(tripId, "editor");
    const activity = await db.query.activities.findFirst({
      where: eq(schema.activities.id, activityId),
      with: { day: true },
    });
    if (!activity || activity.day.tripId !== tripId) throw new Error("Activity not found on this trip");

    let locationNameUpdate: string | null | undefined;
    let latitudeUpdate: string | null | undefined;
    let longitudeUpdate: string | null | undefined;

    if (v.latitude !== undefined) latitudeUpdate = String(v.latitude);
    if (v.longitude !== undefined) longitudeUpdate = String(v.longitude);

    if (v.locationName !== undefined) {
      const trimmedLocation = v.locationName.trim();
      locationNameUpdate = trimmedLocation || null;
      if (!trimmedLocation) {
        latitudeUpdate = null;
        longitudeUpdate = null;
      } else if (trimmedLocation !== (activity.locationName ?? "") && v.latitude === undefined && v.longitude === undefined) {
        const place = await geocodePlace(trimmedLocation);
        latitudeUpdate = place ? String(place.lat) : null;
        longitudeUpdate = place ? String(place.lon) : null;
      }
    }

    await db
      .update(schema.activities)
      .set({
        name: v.name,
        description: v.description !== undefined ? sanitizeRichHtml(v.description) || null : undefined,
        locationName: locationNameUpdate,
        latitude: latitudeUpdate,
        longitude: longitudeUpdate,
        startTime: v.startTime !== undefined ? toDateTime(v.startTime || undefined) : undefined,
        endTime: v.endTime !== undefined ? toDateTime(v.endTime || undefined) : undefined,
        cost: v.cost === null ? null : v.cost !== undefined ? String(v.cost) : undefined,
        currency: v.currency,
        updatedAt: new Date(),
      })
      .where(eq(schema.activities.id, activityId));
    revalidatePath(`/trips/${tripId}`);
    return { id: activityId };
  });
}

export async function deleteActivity(tripId: string, activityId: string): Promise<ActionResult<{ id: string }>> {
  return run(async () => {
    await requireTripPermission(tripId, "editor");
    const activity = await db.query.activities.findFirst({
      where: eq(schema.activities.id, activityId),
      with: { day: true },
    });
    if (!activity || activity.day.tripId !== tripId) throw new Error("Activity not found on this trip");
    await db.delete(schema.activities).where(eq(schema.activities.id, activityId));
    revalidatePath(`/trips/${tripId}`);
    return { id: activityId };
  });
}

/**
 * Reorder activities within a day. Positions are rewritten in one transaction
 * (CLAUDE.md: "update positions in a single transaction").
 */
export async function reorderActivities(
  tripId: string,
  dayId: string,
  input: unknown,
): Promise<ActionResult<{ dayId: string }>> {
  return run(async () => {
    const { orderedIds } = parse(reorderItemsSchema, input);
    await requireTripPermission(tripId, "editor");
    await assertDayInTrip(tripId, dayId);
    await db.transaction(async (tx) => {
      for (const [index, id] of orderedIds.entries()) {
        await tx
          .update(schema.activities)
          .set({ position: index })
          .where(and(eq(schema.activities.id, id), eq(schema.activities.dayId, dayId)));
      }
    });
    revalidatePath(`/trips/${tripId}`);
    return { dayId };
  });
}

/**
 * Move/reorder activities across days (drag-and-drop between days).
 * Each entry assigns `dayId` + `position` to its activities; all updates run
 * in one transaction after verifying every activity belongs to this trip.
 */
export async function reorderActivitiesAcrossDays(
  tripId: string,
  input: unknown,
): Promise<ActionResult<{ tripId: string }>> {
  return run(async () => {
    const { days } = parse(reorderActivitiesAcrossDaysSchema, input);
    await requireTripPermission(tripId, "editor");
    for (const day of days) {
      await assertDayInTrip(tripId, day.dayId);
    }
    const allIds = [...new Set(days.flatMap((d) => d.orderedIds))];
    if (allIds.length > 0) {
      const found = await db
        .select({ id: schema.activities.id })
        .from(schema.activities)
        .innerJoin(schema.days, eq(schema.activities.dayId, schema.days.id))
        .where(and(inArray(schema.activities.id, allIds), eq(schema.days.tripId, tripId)));
      if (found.length !== allIds.length) throw new Error("Activity not found on this trip");
    }
    await db.transaction(async (tx) => {
      for (const day of days) {
        for (const [index, id] of day.orderedIds.entries()) {
          await tx
            .update(schema.activities)
            .set({ dayId: day.dayId, position: index, updatedAt: new Date() })
            .where(eq(schema.activities.id, id));
        }
      }
    });
    revalidatePath(`/trips/${tripId}`);
    return { tripId };
  });
}

/** Reorder days of a trip in one transaction. */
export async function reorderDays(tripId: string, input: unknown): Promise<ActionResult<{ tripId: string }>> {
  return run(async () => {
    const { orderedIds } = parse(reorderItemsSchema, input);
    await requireTripPermission(tripId, "editor");
    await db.transaction(async (tx) => {
      for (const [index, id] of orderedIds.entries()) {
        await tx
          .update(schema.days)
          .set({ position: index })
          .where(and(eq(schema.days.id, id), eq(schema.days.tripId, tripId)));
      }
    });
    revalidatePath(`/trips/${tripId}`);
    return { tripId };
  });
}
