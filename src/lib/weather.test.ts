import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchDayWeather, weatherKindForCode } from "@/lib/weather";

describe("weatherKindForCode", () => {
  it("maps common WMO codes", () => {
    expect(weatherKindForCode(0)).toBe("clear");
    expect(weatherKindForCode(1)).toBe("mainly-clear");
    expect(weatherKindForCode(2)).toBe("partly-cloudy");
    expect(weatherKindForCode(3)).toBe("overcast");
    expect(weatherKindForCode(45)).toBe("fog");
    expect(weatherKindForCode(51)).toBe("drizzle");
    expect(weatherKindForCode(61)).toBe("rain");
    expect(weatherKindForCode(71)).toBe("snow");
    expect(weatherKindForCode(95)).toBe("thunderstorm");
    expect(weatherKindForCode(99)).toBe("thunderstorm");
  });

  it("falls back to unknown", () => {
    expect(weatherKindForCode(999)).toBe("unknown");
  });
});

describe("fetchDayWeather (forecast)", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("requests the daily precipitation_probability_max variable and parses it", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          daily: {
            weather_code: [53],
            temperature_2m_max: [14.1],
            temperature_2m_min: [5.9],
            precipitation_probability_max: [100],
          },
        }),
        { status: 200 },
      ),
    );

    const weather = await fetchDayWeather(1.234, 2.345, new Date("2099-01-01T00:00:00Z"));

    expect(weather).toEqual({ kind: "drizzle", tempMax: 14.1, tempMin: 5.9, precipProb: 100 });
    const calledUrl = new URL(String(fetchSpy.mock.calls[0]?.[0]));
    expect(calledUrl.searchParams.get("daily")).toBe(
      "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max",
    );
  });
});
