import { describe, expect, it } from "vitest";
import {
  locateActivity,
  moveActivityToDay,
  reorderActivityWithinDay,
  type DayBoard,
} from "@/lib/activity-board";
import type { ActivityView } from "@/lib/trip-types";

function activity(id: string): ActivityView {
  return {
    id,
    name: id,
    description: null,
    locationName: null,
    latitude: null,
    longitude: null,
    startTime: null,
    cost: null,
    currency: "NZD",
  };
}

function board(): DayBoard[] {
  return [
    { id: "day-1", dateLabel: "2026-05-01", activities: [activity("a"), activity("b")] },
    { id: "day-2", dateLabel: "2026-05-02", activities: [activity("c")] },
    { id: "day-3", dateLabel: "2026-05-03", activities: [] },
  ];
}

const ids = (days: DayBoard[]) => days.map((d) => d.activities.map((a) => a.id));

describe("locateActivity", () => {
  it("finds day and index", () => {
    expect(locateActivity(board(), "c")).toEqual({ dayId: "day-2", dayIndex: 1, index: 0 });
    expect(locateActivity(board(), "missing")).toBeNull();
  });
});

describe("moveActivityToDay", () => {
  it("moves an activity to another day at the given index", () => {
    const next = moveActivityToDay(board(), "a", "day-2", 0);
    expect(ids(next)).toEqual([["b"], ["a", "c"], []]);
  });

  it("appends to an empty day when index is past the end", () => {
    const next = moveActivityToDay(board(), "b", "day-3", 99);
    expect(ids(next)).toEqual([["a"], ["c"], ["b"]]);
  });

  it("does not mutate the original board", () => {
    const original = board();
    moveActivityToDay(original, "a", "day-2", 1);
    expect(ids(original)).toEqual([["a", "b"], ["c"], []]);
  });

  it("returns the board unchanged for unknown ids", () => {
    const original = board();
    expect(moveActivityToDay(original, "nope", "day-2", 0)).toBe(original);
    expect(moveActivityToDay(original, "a", "nope-day", 0)).toBe(original);
  });
});

describe("reorderActivityWithinDay", () => {
  it("reorders within one day only", () => {
    const next = reorderActivityWithinDay(board(), "day-1", 0, 1);
    expect(ids(next)).toEqual([["b", "a"], ["c"], []]);
  });
});
