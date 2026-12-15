/** Fixed-window rate limiting helpers (pure; storage lives in server/queries). */

export const CHAT_RATE_LIMIT = 10;
export const CHAT_RATE_WINDOW_MS = 60_000;

/** Start of the fixed window containing `now` (UTC minute boundary). */
export function chatWindowStart(now: Date): Date {
  const windowStart = new Date(now);
  windowStart.setUTCSeconds(0, 0);
  return windowStart;
}

export type RateLimitEvaluation = {
  allowed: boolean;
  retryAfterSeconds: number;
  windowStart: Date;
  remaining: number;
};

/**
 * Decide whether another attempt is allowed.
 * `count` is the number of attempts already consumed in the current window.
 */
export function evaluateChatRateLimit({
  count,
  windowStart,
  now,
}: {
  count: number;
  windowStart: Date;
  now: Date;
}): RateLimitEvaluation {
  const resetAt = windowStart.getTime() + CHAT_RATE_WINDOW_MS;
  if (now.getTime() >= resetAt) {
    return {
      allowed: true,
      retryAfterSeconds: 0,
      windowStart: chatWindowStart(now),
      remaining: CHAT_RATE_LIMIT,
    };
  }
  const allowed = count < CHAT_RATE_LIMIT;
  return {
    allowed,
    retryAfterSeconds: allowed ? 0 : Math.ceil((resetAt - now.getTime()) / 1000),
    windowStart,
    remaining: Math.max(CHAT_RATE_LIMIT - count - (allowed ? 1 : 0), 0),
  };
}
