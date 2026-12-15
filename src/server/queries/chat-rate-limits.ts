import { sql } from "drizzle-orm";
import { db } from "@/db/index";
import * as schema from "@/db/schema";
import { chatWindowStart, evaluateChatRateLimit } from "@/lib/rate-limit";

export type ChatRateLimitResult = { allowed: boolean; retryAfterSeconds: number };

/**
 * Consume one chat attempt for an IP in the current fixed window.
 * The increment is atomic via an upsert on (ip, windowStart).
 */
export async function consumeChatRequest(
  ip: string,
  now: Date = new Date(),
): Promise<ChatRateLimitResult> {
  const windowStart = chatWindowStart(now);
  const [row] = await db
    .insert(schema.chatRateLimits)
    .values({ ip, windowStart, count: 1, updatedAt: now })
    .onConflictDoUpdate({
      target: [schema.chatRateLimits.ip, schema.chatRateLimits.windowStart],
      set: { count: sql`${schema.chatRateLimits.count} + 1`, updatedAt: now },
    })
    .returning({ count: schema.chatRateLimits.count });

  const countAfter = row?.count ?? 1;
  const evaluation = evaluateChatRateLimit({ count: countAfter - 1, windowStart, now });
  return { allowed: evaluation.allowed, retryAfterSeconds: evaluation.retryAfterSeconds };
}
