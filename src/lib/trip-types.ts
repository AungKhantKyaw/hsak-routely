import type { Activity, Booking, Day, TripMember, User } from "@/db/schema";

/** Plain serializable shape passed from server pages to client components. */
export type WeatherKind =
  | "clear"
  | "mainly-clear"
  | "partly-cloudy"
  | "overcast"
  | "fog"
  | "drizzle"
  | "rain"
  | "snow"
  | "thunderstorm"
  | "unknown";

/** Serializable daily weather shown on a day column. */
export type WeatherView = {
  kind: WeatherKind;
  tempMax: number;
  tempMin: number;
  precipProb: number | null;
};

export const WEATHER_LABELS: Record<WeatherKind, string> = {
  clear: "Sunny",
  "mainly-clear": "Mostly sunny",
  "partly-cloudy": "Partly cloudy",
  overcast: "Overcast",
  fog: "Foggy",
  drizzle: "Drizzle",
  rain: "Rain",
  snow: "Snow",
  thunderstorm: "Thunderstorms",
  unknown: "—",
};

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

/** Plain serializable booking shape passed from server pages to client components. */
export type BookingView = {
  id: string;
  kind: Booking["kind"];
  title: string;
  provider: string | null;
  confirmationCode: string | null;
  startsAt: string | null;
  endsAt: string | null;
  locationName: string | null;
  cost: string | null;
  currency: string;
  notes: string | null;
};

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
