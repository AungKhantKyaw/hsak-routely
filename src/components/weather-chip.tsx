import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  Droplets,
  Sun,
  type LucideIcon,
} from "lucide-react";
import { WEATHER_LABELS, type WeatherKind, type WeatherView } from "@/lib/trip-types";

const WEATHER_ICONS: Record<WeatherKind, LucideIcon> = {
  clear: Sun,
  "mainly-clear": CloudSun,
  "partly-cloudy": CloudSun,
  overcast: Cloud,
  fog: CloudFog,
  drizzle: CloudDrizzle,
  rain: CloudRain,
  snow: CloudSnow,
  thunderstorm: CloudLightning,
  unknown: CloudSun,
};

/**
 * Per-day weather chip. Shows the forecast when available; when the day has a
 * located activity but no forecast yet (beyond Open-Meteo's horizon), shows a
 * "coming closer" hint. Renders nothing when the day has no location.
 */
export function WeatherChip({
  weather,
  located,
}: {
  weather: WeatherView | null | undefined;
  located: boolean;
}) {
  if (weather) {
    const Icon = WEATHER_ICONS[weather.kind];
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border bg-background/70 px-2.5 py-1 text-xs text-muted-foreground">
        <Icon className="size-3.5 text-foreground/70" aria-hidden />
        <span className="font-semibold text-foreground">{WEATHER_LABELS[weather.kind]}</span>
        <span>
          {Math.round(weather.tempMax)}° / {Math.round(weather.tempMin)}°
        </span>
        {weather.precipProb != null && (
          <span className="inline-flex items-center gap-0.5">
            <Droplets className="size-3 text-sky-500" aria-hidden />
            {weather.precipProb}%
          </span>
        )}
      </span>
    );
  }
  if (!located) return null;
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-dashed px-2.5 py-1 text-xs text-muted-foreground">
      <CloudSun className="size-3.5" aria-hidden />
      Forecast available closer to your trip
    </span>
  );
}
