import { asc, eq } from "drizzle-orm";
import { db } from "@/db/index";
import * as schema from "@/db/schema";

/** Public-facing activity shape — mirrors what the share page already shows. */
export type McpTripActivity = {
  name: string;
  description: string | null;
  locationName: string | null;
  startTime: string | null;
  endTime: string | null;
  cost: string | null;
  currency: string;
};

/** Public-facing day shape: ISO date plus its activities in itinerary order. */
export type McpTripDay = {
  date: string;
  activities: McpTripActivity[];
};

/** Public-facing trip shape. Internal ids, owner data and the share token are excluded. */
export type McpTrip = {
  name: string;
  description: string | null;
  startDate: string | null;
  endDate: string | null;
  days: McpTripDay[];
};

export type GetTripByShareTokenResult =
  | { ok: true; trip: McpTrip }
  | { ok: false; error: "not_found" };

const SHARE_TOKEN_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Load a trip by its public share token, shaped for external consumers (MCP).
 * Returns only data a public share page already shows — no owner IDs, member
 * emails, bookings, or the share token itself. Malformed and unknown tokens
 * both resolve to `{ ok: false, error: "not_found" }` instead of throwing.
 */
export async function getTripByShareToken(
  shareToken: string,
): Promise<GetTripByShareTokenResult> {
  if (!SHARE_TOKEN_PATTERN.test(shareToken)) {
    return { ok: false, error: "not_found" };
  }

  const trip = await db.query.trips.findFirst({
    where: eq(schema.trips.shareToken, shareToken),
    with: {
      days: {
        orderBy: [asc(schema.days.position), asc(schema.days.date)],
        with: { activities: { orderBy: [asc(schema.activities.position)] } },
      },
    },
  });

  if (!trip) return { ok: false, error: "not_found" };

  return {
    ok: true,
    trip: {
      name: trip.name,
      description: trip.description,
      startDate: trip.startDate?.toISOString().slice(0, 10) ?? null,
      endDate: trip.endDate?.toISOString().slice(0, 10) ?? null,
      days: trip.days.map((day) => ({
        date: day.date.toISOString().slice(0, 10),
        activities: day.activities.map((activity) => ({
          name: activity.name,
          description: activity.description,
          locationName: activity.locationName,
          startTime: activity.startTime?.toISOString() ?? null,
          endTime: activity.endTime?.toISOString() ?? null,
          cost: activity.cost,
          currency: activity.currency,
        })),
      })),
    },
  };
}
