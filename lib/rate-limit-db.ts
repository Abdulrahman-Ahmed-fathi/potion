import { prisma } from "@/lib/prisma";

interface UpsertRow {
  count: number;
  resetAt: Date;
}

export interface RateLimitOptions {
  /**
   * When true (customer-facing routes like orders and contact), DB errors are
   * logged and the request is allowed through. When false (admin login), DB
   * errors propagate so brute-force protection fails closed.
   */
  failOpen?: boolean;
}

/** Lazily removes expired rate-limit rows (~2% of calls) so the table stays small. */
function maybeCleanupExpired(): void {
  if (Math.random() >= 0.02) return;
  void prisma.rateLimit
    .deleteMany({ where: { resetAt: { lt: new Date() } } })
    .catch(() => {});
}

async function incrementBucket(key: string, windowMs: number): Promise<UpsertRow> {
  maybeCleanupExpired();
  const nextReset = new Date(Date.now() + windowMs);
  const rows = await prisma.$queryRaw<UpsertRow[]>`
    INSERT INTO "RateLimit" ("key", "count", "resetAt")
    VALUES (${key}, 1, ${nextReset})
    ON CONFLICT ("key") DO UPDATE
      SET "count" = CASE
            WHEN "RateLimit"."resetAt" <= NOW() THEN 1
            ELSE "RateLimit"."count" + 1
          END,
          "resetAt" = CASE
            WHEN "RateLimit"."resetAt" <= NOW() THEN EXCLUDED."resetAt"
            ELSE "RateLimit"."resetAt"
          END
    RETURNING "count", "resetAt"
  `;
  return rows[0] ?? { count: 1, resetAt: nextReset };
}

/**
 * Atomically consumes one hit in the database-backed RateLimit table.
 * Returns `true` if within limit, `false` when exceeded.
 */
export async function checkDbRateLimit(
  key: string,
  max = 5,
  windowMs = 3600000,
  options: RateLimitOptions = {}
): Promise<boolean> {
  try {
    const row = await incrementBucket(key, windowMs);
    return row.count <= max;
  } catch (err) {
    if (options.failOpen) {
      console.error("[rate-limit-db] checkDbRateLimit failed, failing open:", err);
      return true;
    }
    throw err;
  }
}

/** Checks whether the key has already reached `max` hits without consuming a hit. */
export async function isDbRateLimited(
  key: string,
  max: number,
  options: RateLimitOptions = {}
): Promise<boolean> {
  try {
    const row = await prisma.rateLimit.findUnique({ where: { key } });
    if (!row || row.resetAt.getTime() <= Date.now()) return false;
    return row.count >= max;
  } catch (err) {
    if (options.failOpen) {
      console.error("[rate-limit-db] isDbRateLimited failed, failing open:", err);
      return false;
    }
    throw err;
  }
}

/** Records one hit without checking against a limit (e.g., after a failed login or created order). */
export async function recordDbHit(
  key: string,
  windowMs = 3600000,
  options: RateLimitOptions = {}
): Promise<void> {
  try {
    await incrementBucket(key, windowMs);
  } catch (err) {
    if (options.failOpen) {
      console.error("[rate-limit-db] recordDbHit failed, failing open:", err);
      return;
    }
    throw err;
  }
}

/** Clears a rate-limit key (e.g., after a successful admin login). */
export async function resetDbRateLimit(key: string): Promise<void> {
  await prisma.rateLimit.deleteMany({ where: { key } });
}

/** Seconds until the bucket resets (for the Retry-After header). */
export async function dbRetryAfterSeconds(key: string): Promise<number> {
  try {
    const row = await prisma.rateLimit.findUnique({ where: { key } });
    if (!row) return 1;
    return Math.max(1, Math.ceil((row.resetAt.getTime() - Date.now()) / 1000));
  } catch {
    return 1;
  }
}
