import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/db/index", () => ({
  db: { query: { trips: { findFirst: vi.fn() } } },
}));

import { db } from "@/db/index";
import { getTripByShareToken } from "@/server/queries/get-trip-by-share-token";

const findFirst = vi.mocked(db.query.trips.findFirst);

const TOKEN = "123e4567-e89b-42d3-a456-426614174000";

function fixtureTrip() {
  return {
    id: "11111111-1111-4111-8111-111111111111",
    name: "Summer in Kyoto (Demo)",
    description: "Temples and food markets",
    startDate: new Date("2026-07-10T00:00:00Z"),
    endDate: new Date("2026-07-12T00:00:00Z"),
    shareToken: TOKEN,
    isPublic: true,
    ownerId: "owner-secret-id",
    ownerEmail: "owner@example.com",
    days: [
      {
        id: "day-1",
        date: new Date("2026-07-10T00:00:00Z"),
        position: 0,
        activities: [
          {
            id: "activity-1",
            name: "Fushimi Inari Taisha",
            description: "Torii gates",
            locationName: "Fushimi Inari, Kyoto",
            latitude: "34.9671",
            longitude: "135.7727",
            startTime: new Date("2026-07-10T09:00:00Z"),
            endTime: null,
            cost: "500",
            currency: "JPY",
            position: 0,
          },
        ],
      },
    ],
  };
}

describe("getTripByShareToken", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns the public trip shape for a valid token", async () => {
    findFirst.mockResolvedValue(fixtureTrip() as never);

    const result = await getTripByShareToken(TOKEN);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.trip.name).toBe("Summer in Kyoto (Demo)");
    expect(result.trip.startDate).toBe("2026-07-10");
    expect(result.trip.days).toHaveLength(1);
    expect(result.trip.days[0]?.date).toBe("2026-07-10");
    expect(result.trip.days[0]?.activities[0]).toEqual({
      name: "Fushimi Inari Taisha",
      description: "Torii gates",
      locationName: "Fushimi Inari, Kyoto",
      startTime: "2026-07-10T09:00:00.000Z",
      endTime: null,
      cost: "500",
      currency: "JPY",
    });
  });

  it("never exposes owner ids, emails, internal ids, or the share token", async () => {
    findFirst.mockResolvedValue(fixtureTrip() as never);

    const result = await getTripByShareToken(TOKEN);

    const serialized = JSON.stringify(result);
    expect(serialized).not.toContain(TOKEN);
    expect(serialized).not.toContain("owner-secret-id");
    expect(serialized).not.toContain("owner@example.com");
    expect(serialized).not.toContain("11111111-1111-4111-8111-111111111111");
    expect(serialized).not.toContain("activity-1");
  });

  it("returns not_found for an unknown token", async () => {
    findFirst.mockResolvedValue(undefined as never);

    const result = await getTripByShareToken(TOKEN);

    expect(result).toEqual({ ok: false, error: "not_found" });
  });

  it("returns not_found for malformed tokens without querying the DB", async () => {
    for (const bad of ["", "not-a-token", "12345"]) {
      const result = await getTripByShareToken(bad);
      expect(result).toEqual({ ok: false, error: "not_found" });
    }
    expect(findFirst).not.toHaveBeenCalled();
  });
});
