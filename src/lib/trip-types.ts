import type { Activity, Day, TripMember, User } from "@/db/schema";

/** Plain serializable shape passed from server pages to client components. */
export type ActivityView = {
  id: string;
  name: string;
  description: string | null;
  locationName: string | null;
  latitude: string | null;
  longitude: string | null;
  startTime: string | null;
  cost: string | null;
  currency: string;
};

export type DayWithActivities = Day & { activities: Activity[] };

export type MemberView = Pick<TripMember, "id" | "role"> & {
  user: Pick<User, "id" | "email" | "name">;
};

export function toActivityView(activity: Activity): ActivityView {
  return {
    id: activity.id,
    name: activity.name,
    description: activity.description,
    locationName: activity.locationName,
    latitude: activity.latitude,
    longitude: activity.longitude,
    startTime: activity.startTime ? activity.startTime.toISOString() : null,
    cost: activity.cost,
    currency: activity.currency,
  };
}
