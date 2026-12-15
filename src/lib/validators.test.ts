import { describe, expect, it } from "vitest";
import {
  createActivitySchema,
  createBookingSchema,
  createDaySchema,
  createTripSchema,
  getTripInputSchema,
  updateActivitySchema,
  updateTripSchema,
} from "@/lib/validators";

describe("getTripInputSchema", () => {
  it("accepts a UUID share token", () => {
    const parsed = getTripInputSchema.safeParse({
      shareToken: "123e4567-e89b-42d3-a456-426614174000",
    });
    expect(parsed.success).toBe(true);
  });

  it("rejects empty, malformed, and wrong-typed input", () => {
    expect(getTripInputSchema.safeParse({ shareToken: "" }).success).toBe(false);
    expect(getTripInputSchema.safeParse({ shareToken: "not-a-token" }).success).toBe(false);
    expect(getTripInputSchema.safeParse({ shareToken: 42 }).success).toBe(false);
    expect(getTripInputSchema.safeParse({ shareToken: null }).success).toBe(false);
    expect(getTripInputSchema.safeParse({}).success).toBe(false);
  });
});

describe("createTripSchema", () => {
  it("requires a name", () => {
    expect(createTripSchema.safeParse({ name: "" }).success).toBe(false);
    expect(createTripSchema.safeParse({ name: "Japan" }).success).toBe(true);
  });

  it("rejects end before start on update", () => {
    expect(updateTripSchema.safeParse({ startDate: "2026-05-10", endDate: "2026-05-01" }).success).toBe(false);
    expect(updateTripSchema.safeParse({ startDate: "2026-05-01", endDate: "2026-05-10" }).success).toBe(true);
  });

  it("allows null dates on update (clearing them in the edit form)", () => {
    const parsed = updateTripSchema.safeParse({ name: "New name", startDate: null, endDate: null });
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.startDate).toBeNull();
  });
});

describe("createDaySchema", () => {
  it("only accepts YYYY-MM-DD dates", () => {
    expect(createDaySchema.safeParse({ date: "2026-05-01" }).success).toBe(true);
    expect(createDaySchema.safeParse({ date: "01/05/2026" }).success).toBe(false);
  });
});

describe("createActivitySchema", () => {
  it("coerces numeric cost and rejects negatives", () => {
    const ok = createActivitySchema.safeParse({ name: "Train", cost: "42.5" });
    expect(ok.success).toBe(true);
    if (ok.success) expect(ok.data.cost).toBe(42.5);
    expect(createActivitySchema.safeParse({ name: "Train", cost: -1 }).success).toBe(false);
  });

  it("defaults currency to NZD", () => {
    const parsed = createActivitySchema.parse({ name: "Lunch" });
    expect(parsed.currency).toBe("NZD");
  });
});

describe("updateActivitySchema", () => {
  it("allows partial updates without injecting default currency and accepts null cost", () => {
    const parsed = updateActivitySchema.parse({ name: "Dinner", cost: null });
    expect(parsed.name).toBe("Dinner");
    expect(parsed.cost).toBeNull();
    expect(parsed.currency).toBeUndefined();
  });
});

describe("createBookingSchema", () => {
  it("accepts a flight booking with a confirmation code", () => {
    const parsed = createBookingSchema.parse({
      kind: "flight",
      title: "NZ123 Auckland to Wellington",
      provider: "Air New Zealand",
      confirmationCode: "XKCD42",
    });
    expect(parsed.kind).toBe("flight");
    expect(parsed.currency).toBe("NZD");
  });

  it("rejects unknown kinds and ends before starts", () => {
    expect(createBookingSchema.safeParse({ kind: "spaceship", title: "X" }).success).toBe(false);
    expect(
      createBookingSchema.safeParse({
        kind: "hotel",
        title: "Hotel",
        startsAt: "2026-05-10T15:00:00.000Z",
        endsAt: "2026-05-09T11:00:00.000Z",
      }).success,
    ).toBe(false);
  });
});
