import { describe, expect, it } from "vitest";
import {
  CHAT_RATE_LIMIT,
  chatWindowStart,
  evaluateChatRateLimit,
} from "@/lib/rate-limit";

describe("chatWindowStart", () => {
  it("truncates to the UTC minute", () => {
    expect(chatWindowStart(new Date("2026-05-01T12:34:56.789Z")).toISOString()).toBe(
      "2026-05-01T12:34:00.000Z",
    );
  });
});

describe("evaluateChatRateLimit", () => {
  const windowStart = new Date("2026-05-01T12:34:00Z");
  const now = new Date("2026-05-01T12:34:18Z");

  it("allows attempts under the limit", () => {
    const result = evaluateChatRateLimit({ count: 3, windowStart, now });
    expect(result.allowed).toBe(true);
    expect(result.remaining).toBe(CHAT_RATE_LIMIT - 4);
    expect(result.retryAfterSeconds).toBe(0);
  });

  it("blocks at the limit with a retry-after inside the window", () => {
    const result = evaluateChatRateLimit({ count: CHAT_RATE_LIMIT, windowStart, now });
    expect(result.allowed).toBe(false);
    expect(result.retryAfterSeconds).toBe(42);
    expect(result.remaining).toBe(0);
  });

  it("resets once the window has passed", () => {
    const result = evaluateChatRateLimit({
      count: CHAT_RATE_LIMIT,
      windowStart,
      now: new Date("2026-05-01T12:35:00Z"),
    });
    expect(result.allowed).toBe(true);
    expect(result.windowStart.toISOString()).toBe("2026-05-01T12:35:00.000Z");
  });
});
