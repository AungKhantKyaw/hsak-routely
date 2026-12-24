/**
 * Daily weather from Open-Meteo (free, no API key).
 * Upcoming dates use the forecast API; past dates use the archive API so
 * completed trips show the weather that actually happened.
 * Results are cached in-memory for an hour.
 */
import type { WeatherKind, WeatherView } from "@/lib/trip-types";

const CACHE_TTL_MS = 60 * 60 * 1000;
const cache = new Map<string, { at: number; value: WeatherView | null }>();

/** Map an Open-Meteo WMO weather code to our display kind. */
export function weatherKindForCode(code: number): WeatherKind {
  if (code === 0) return "clear";
  if (code === 1) return "mainly-clear";
  if (code === 2) return "partly-cloudy";
  if (code === 3) return "overcast";
  if (code === 45 || code === 48) return "fog";
  if (code === 51 || code === 53 || code === 55) return "drizzle";
  if (code === 56 || code === 57) return "drizzle";
  if (code === 61 || code === 63 || code === 65 || code === 66 || code === 67) return "rain";
  if (code === 71 || code === 73 || code === 75 || code === 77) return "snow";
  if (code === 80 || code === 81 || code === 82) return "rain";
  if (code === 85 || code === 86) return "snow";
  if (code === 95 || code === 96 || code === 99) return "thunderstorm";
  return "unknown";
}

type OpenMeteoResponse = {
  daily?: {
    weather_code?: Array<number | null>;
    temperature_2m_max?: Array<number | null>;
    temperature_2m_min?: Array<number | null>;
    precipitation_probability_max?: Array<number | null>;
  };
};

function firstNumber(values: Array<number | null> | undefined): number | null {
  const value = values?.[0];
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

/**
 * Weather for one place on one date, or null when unavailable
 * (e.g. forecast dates beyond Open-Meteo's ~16-day horizon).
 */
export async function fetchDayWeather(
  latitude: number,
  longitude: number,
  date: Date,
): Promise<WeatherView | null> {
  const dateISO = date.toISOString().slice(0, 10);
  const cacheKey = `${latitude.toFixed(3)},${longitude.toFixed(3)},${dateISO}`;
  const cached = cache.get(cacheKey);
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) return cached.value;

  const value = await (async (): Promise<WeatherView | null> => {
    try {
      const isPast = dateISO < new Date().toISOString().slice(0, 10);
      const base = isPast
        ? "https://archive-api.open-meteo.com/v1/archive"
        : "https://api.open-meteo.com/v1/forecast";
      const url = new URL(base);
      url.searchParams.set("latitude", String(latitude));
      url.searchParams.set("longitude", String(longitude));
      url.searchParams.set(
        "daily",
        isPast
          ? "weather_code,temperature_2m_max,temperature_2m_min"
          : "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max",
      );
      url.searchParams.set("timezone", "auto");
      url.searchParams.set("start_date", dateISO);
      url.searchParams.set("end_date", dateISO);

      const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
      if (!res.ok) return null;
      const data = (await res.json()) as OpenMeteoResponse;
      const code = firstNumber(data.daily?.weather_code);
      const tempMax = firstNumber(data.daily?.temperature_2m_max);
      const tempMin = firstNumber(data.daily?.temperature_2m_min);
      if (code === null || tempMax === null || tempMin === null) return null;
      return {
        kind: weatherKindForCode(code),
        tempMax,
        tempMin,
        precipProb: isPast ? null : firstNumber(data.daily?.precipitation_probability_max),
      };
    } catch {
      return null;
    }
  })();

  cache.set(cacheKey, { at: Date.now(), value });
  return value;
}

export type WeatherDayInput = {
  id: string;
  date: Date;
  activities: Array<{ latitude: string | null; longitude: string | null }>;
};

/** Weather per day, from each day's first activity that has coordinates. */
export async function fetchWeatherByDay(
  days: WeatherDayInput[],
): Promise<Map<string, WeatherView | null>> {
  const result = new Map<string, WeatherView | null>();
  await Promise.all(
    days.map(async (day) => {
      const located = day.activities.find((a) => a.latitude && a.longitude);
      const lat = located ? Number(located.latitude) : NaN;
      const lon = located ? Number(located.longitude) : NaN;
      const weather =
        located && Number.isFinite(lat) && Number.isFinite(lon)
          ? await fetchDayWeather(lat, lon, day.date)
          : null;
      result.set(day.id, weather);
    }),
  );
  return result;
}
