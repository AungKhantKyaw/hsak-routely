import { describe, expect, it } from "vitest";
import { weatherKindForCode } from "@/lib/weather";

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
