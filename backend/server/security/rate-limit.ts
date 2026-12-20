import "server-only";
import { sql } from "drizzle-orm";
import { AppError } from "@/lib/api/response";
import { getDb } from "@/server/db/client";
import { rateLimits } from "@/server/db/schema";

export interface RateLimitPolicy {
  key: string;
  limit: number;
  windowSeconds: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: Date;
}

export interface RateLimitStore {
  consume(policy: RateLimitPolicy, now?: Date): Promise<RateLimitResult>;
}

/**
 * PostgreSQL-backed rate limiter (Architecture Section 2 & 15).
 * Uses atomic UPSERT to work reliably across stateless serverless functions.
 */
export const postgresRateLimitStore: RateLimitStore = {
  async consume(
    policy: RateLimitPolicy,
    now = new Date(),
  ): Promise<RateLimitResult> {
    const db = getDb();
    const expiresAt = new Date(now.getTime() + policy.windowSeconds * 1000);
    const nowIso = now.toISOString();
    const expiresAtIso = expiresAt.toISOString();

    const rows = await db
      .insert(rateLimits)
      .values({
        key: policy.key,
        count: 1,
        windowStartedAt: now,
        expiresAt,
      })
      .onConflictDoUpdate({
        target: rateLimits.key,
        set: {
          count: sql`CASE WHEN ${rateLimits.expiresAt} <= ${nowIso}::timestamptz THEN 1 ELSE ${rateLimits.count} + 1 END`,
          windowStartedAt: sql`CASE WHEN ${rateLimits.expiresAt} <= ${nowIso}::timestamptz THEN ${nowIso}::timestamptz ELSE ${rateLimits.windowStartedAt} END`,
          expiresAt: sql`CASE WHEN ${rateLimits.expiresAt} <= ${nowIso}::timestamptz THEN ${expiresAtIso}::timestamptz ELSE ${rateLimits.expiresAt} END`,
        },
      })
      .returning({
        count: rateLimits.count,
        expiresAt: rateLimits.expiresAt,
      });

    const record = rows[0];
    const currentCount = record?.count ?? 1;
    const resetAt = record?.expiresAt ?? expiresAt;
    const allowed = currentCount <= policy.limit;

    return {
      allowed,
      remaining: Math.max(0, policy.limit - currentCount),
      resetAt,
    };
  },
};

/**
 * Deterministic in-memory rate limit store for unit tests.
 */
export function createInMemoryRateLimitStore(): RateLimitStore {
  const buckets = new Map<string, { count: number; expiresAt: Date }>();

  return {
    async consume(
      policy: RateLimitPolicy,
      now = new Date(),
    ): Promise<RateLimitResult> {
      const existing = buckets.get(policy.key);
      if (!existing || existing.expiresAt.getTime() <= now.getTime()) {
        const expiresAt = new Date(now.getTime() + policy.windowSeconds * 1000);
        buckets.set(policy.key, { count: 1, expiresAt });
        return {
          allowed: 1 <= policy.limit,
          remaining: Math.max(0, policy.limit - 1),
          resetAt: expiresAt,
        };
      }

      existing.count += 1;
      const allowed = existing.count <= policy.limit;
      return {
        allowed,
        remaining: Math.max(0, policy.limit - existing.count),
        resetAt: existing.expiresAt,
      };
    },
  };
}

export async function enforceRateLimit(
  policy: RateLimitPolicy,
  store: RateLimitStore = postgresRateLimitStore,
  now?: Date,
): Promise<RateLimitResult> {
  const result = await store.consume(policy, now);
  if (!result.allowed) {
    throw new AppError({
      code: "RATE_LIMITED",
      message: "Terlalu banyak permintaan. Silakan coba lagi beberapa saat lagi.",
      status: 429,
      details: {
        retryAfterSeconds: Math.max(
          1,
          Math.ceil(
            (result.resetAt.getTime() - (now ?? new Date()).getTime()) / 1000,
          ),
        ),
      },
    });
  }
  return result;
}
