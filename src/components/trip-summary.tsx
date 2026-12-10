import { formatTotals } from "@/lib/budget";
import type { DayWithActivities, WeatherView } from "@/lib/trip-types";
import type { MapPoint } from "@/components/trip-map";
import { RichTextContent } from "@/components/rich-text-content";
import { TripMap } from "@/components/trip-map";
import { WeatherChip } from "@/components/weather-chip";

export function mapPoints(days: DayWithActivities[]): MapPoint[] {
  const points: MapPoint[] = [];
  for (const day of days) {
    for (const activity of day.activities) {
      const lat = activity.latitude ? Number(activity.latitude) : NaN;
      const lon = activity.longitude ? Number(activity.longitude) : NaN;
      if (Number.isFinite(lat) && Number.isFinite(lon)) {
        points.push({ lat, lon, label: activity.locationName || activity.name });
      }
    }
  }
  return points;
}

/** Read-only itinerary rendering, shared by the public share page. */
export function TripSummary({
  days,
  weatherByDay,
}: {
  days: DayWithActivities[];
  weatherByDay?: Map<string, WeatherView | null>;
}) {
  const all = days.flatMap((d) => d.activities);
  const totals = formatTotals(all);

  return (
    <div className="flex flex-col gap-6">
      {totals && (
        <p className="text-sm font-medium">
          Estimated budget: <span>{totals}</span>
        </p>
      )}
      <TripMap points={mapPoints(days)} />

      {days.length === 0 ? (
        <p className="text-muted-foreground">This trip has no days planned yet.</p>
      ) : (
        days.map((day) => (
          <section key={day.id} className="flex break-inside-avoid flex-col gap-2">
            <h2 className="font-semibold">{day.date.toISOString().slice(0, 10)}</h2>
            {weatherByDay && (
              <WeatherChip
                weather={weatherByDay.get(day.id)}
                located={day.activities.some((a) => a.latitude && a.longitude)}
              />
            )}
            {day.activities.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nothing planned yet.</p>
            ) : (
              <ul className="flex flex-col gap-1">
                {day.activities.map((activity) => (
                  <li key={activity.id} className="rounded-lg border px-3 py-2">
                    <span className="font-medium">{activity.name}</span>
                    {activity.cost && (
                      <span className="ml-2 text-sm text-muted-foreground">
                        {activity.currency} {Number(activity.cost).toFixed(2)}
                      </span>
                    )}
                    {activity.locationName && (
                      <span className="block text-sm text-muted-foreground">{activity.locationName}</span>
                    )}
                    {activity.description && (
                      <RichTextContent html={activity.description} className="mt-1" />
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))
      )}
    </div>
  );
}
