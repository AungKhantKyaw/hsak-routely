import type { ActivityView, WeatherView } from "@/lib/trip-types";

/** Client-side board model: one list per day. */
export type DayBoard = {
  id: string;
  dateLabel: string;
  activities: ActivityView[];
  weather?: WeatherView | null;
};

export type ActivityLocation = { dayId: string; dayIndex: number; index: number };

export function locateActivity(days: DayBoard[], activityId: string): ActivityLocation | null {
  for (const [dayIndex, day] of days.entries()) {
    const index = day.activities.findIndex((a) => a.id === activityId);
    if (index >= 0) return { dayId: day.id, dayIndex, index };
  }
  return null;
}

/**
 * Return a new board with the activity moved into `toDayId` at `index`
 * (clamped to the target day's bounds). The source day keeps its remaining
 * activities in their existing relative order.
 */
export function moveActivityToDay(
  days: DayBoard[],
  activityId: string,
  toDayId: string,
  index: number,
): DayBoard[] {
  const location = locateActivity(days, activityId);
  if (!location) return days;
  const target = days.find((d) => d.id === toDayId);
  if (!target) return days;

  const activity = days[location.dayIndex]?.activities[location.index];
  if (!activity) return days;

  return days.map((day) => {
    const activities = [...day.activities];
    if (day.id === location.dayId) activities.splice(location.index, 1);
    if (day.id === toDayId) {
      const clamped = Math.max(0, Math.min(index, activities.length));
      activities.splice(clamped, 0, activity);
    }
    return { ...day, activities };
  });
}

/** Return a new board with one activity reordered within its day. */
export function reorderActivityWithinDay(
  days: DayBoard[],
  dayId: string,
  fromIndex: number,
  toIndex: number,
): DayBoard[] {
  return days.map((day) => {
    if (day.id !== dayId) return day;
    const activities = [...day.activities];
    const [moved] = activities.splice(fromIndex, 1);
    if (!moved) return day;
    activities.splice(toIndex, 0, moved);
    return { ...day, activities };
  });
}
