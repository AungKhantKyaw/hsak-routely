import { describe, expect, it } from "vitest";
import { addOneYear, daysBetween, plannedMessage, tripCountdown } from "@/lib/trip-dates";

const now = new Date("2026-05-01T12:00:00Z");

describe("daysBetween", () => {
  it("counts whole days ignoring time of day", () => {
    expect(daysBetween(now, new Date("2026-05-11T01:00:00Z"))).toBe(10);
    expect(daysBetween(now, new Date("2026-04-30T23:00:00Z"))).toBe(-1);
  });
});

describe("tripCountdown", () => {
  it("counts down to a future trip", () => {
    expect(tripCountdown(new Date("2026-05-11Z"), new Date("2026-05-20Z"), now)).toEqual({
      label: "Starts in 10 days",
      kind: "upcoming",
    });
    expect(tripCountdown(new Date("2026-05-02Z"), null, now)?.label).toBe("Starts in 1 day");
  });

  it("marks today and in-progress trips", () => {
    expect(tripCountdown(new Date("2026-05-01Z"), new Date("2026-05-05Z"), now)?.kind).toBe(
      "ongoing",
    );
    expect(
      tripCountdown(new Date("2026-04-28Z"), new Date("2026-05-05Z"), now)?.label,
    ).toBe("Trip in progress");
  });

  it("marks completed trips and dateless trips", () => {
    expect(tripCountdown(new Date("2026-04-01Z"), new Date("2026-04-10Z"), now)).toEqual({
      label: "Trip completed",
      kind: "completed",
    });
    expect(tripCountdown(null, null, now)).toBeNull();
  });
});

describe("addOneYear", () => {
  it("shifts the UTC date forward one year without mutating the input", () => {
    const original = new Date("2026-07-10T09:00:00Z");
    const shifted = addOneYear(original);
    expect(shifted.toISOString()).toBe("2027-07-10T09:00:00.000Z");
    expect(original.toISOString()).toBe("2026-07-10T09:00:00.000Z");
  });
});

describe("plannedMessage", () => {
  it("encourages based on progress", () => {
    expect(plannedMessage(0, 5)).toBe("Every great trip starts with a first plan.");
    expect(plannedMessage(2, 5)).toBe("Keep going — 3 more days to fill with adventure.");
    expect(plannedMessage(4, 5)).toBe("Keep going — 1 more day to fill with adventure.");
    expect(plannedMessage(5, 5)).toBe("Fully planned — time to get excited!");
  });
});
