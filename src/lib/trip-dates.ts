/** Trip countdown helpers (UTC date-only math, so results are timezone-stable). */

export type TripCountdown = { label: string; kind: "upcoming" | "ongoing" | "completed" };

function utcDay(date: Date): number {
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}

/** Whole days from `from` to `to` (positive when `to` is in the future). */
export function daysBetween(from: Date, to: Date): number {
  return Math.round((utcDay(to) - utcDay(from)) / 86_400_000);
}

function plural(days: number): string {
  return `${days} ${days === 1 ? "day" : "days"}`;
}

/** Where a trip sits relative to today: upcoming, in progress, or completed. */
export function tripCountdown(
  start: Date | null | undefined,
  end: Date | null | undefined,
  now: Date = new Date(),
): TripCountdown | null {
  if (!start && !end) return null;

  const untilStart = start ? daysBetween(now, start) : null;
  const untilEnd = end ? daysBetween(now, end) : null;

  if (untilStart !== null && untilStart > 0) {
    return { label: `Starts in ${plural(untilStart)}`, kind: "upcoming" };
  }
  if (untilStart === 0) {
    return { label: "Starts today — have an amazing trip!", kind: "ongoing" };
  }
  if (untilEnd !== null && untilEnd < 0) {
    return { label: "Trip completed", kind: "completed" };
  }
  return { label: "Trip in progress", kind: "ongoing" };
}

/** Shift a UTC date forward by one year (used when duplicating a trip). */
export function addOneYear(date: Date): Date {
  const next = new Date(date);
  next.setUTCFullYear(next.getUTCFullYear() + 1);
  return next;
}

/** Encouraging line based on how many of the trip's days have activities. */
export function plannedMessage(plannedDays: number, totalDays: number): string {
  if (totalDays === 0) return "Every great trip starts with a first plan.";
  if (plannedDays === 0) return "Every great trip starts with a first plan.";
  if (plannedDays >= totalDays) return "Fully planned — time to get excited!";
  const remaining = totalDays - plannedDays;
  return `Keep going — ${remaining} more ${remaining === 1 ? "day" : "days"} to fill with adventure.`;
}
