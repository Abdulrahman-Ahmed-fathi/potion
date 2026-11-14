// In-memory rate limiter. State resets on server restart and is NOT shared
// across instances/serverless invocations — good enough as a first line of
// defence; for multi-instance production, back it with Redis (or similar).
//
// Edge-runtime safe (no Node APIs): it is also imported by middleware.ts.

interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();

// Keep memory bounded: expired buckets are swept once the map grows.
const SWEEP_THRESHOLD = 5000;

function sweep(now: number) {
  if (buckets.size < SWEEP_THRESHOLD) return;
  buckets.forEach((bucket, key) => {
    if (now > bucket.resetAt) buckets.delete(key);
  });
}

function activeBucket(key: string, now: number): Bucket | undefined {
  const bucket = buckets.get(key);
  if (!bucket || now > bucket.resetAt) return undefined;
  return bucket;
}

/**
 * Consume one hit. Returns `false` when the limit is already reached.
 * (Used as-is for login throttling and for "every request" abuse caps.)
 */
export function checkRateLimit(key: string, max = 5, windowMs = 3600000): boolean {
  const now = Date.now();
  sweep(now);
  const bucket = activeBucket(key, now);

  if (!bucket) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (bucket.count >= max) return false;
  bucket.count++;
  return true;
}

/** Is the limit already reached? Does NOT consume a hit. */
export function isRateLimited(key: string, max: number): boolean {
  const bucket = activeBucket(key, Date.now());
  return !!bucket && bucket.count >= max;
}

/** Record one hit without checking (call it after the action succeeded). */
export function recordHit(key: string, windowMs = 3600000): void {
  const now = Date.now();
  sweep(now);
  const bucket = activeBucket(key, now);
  if (!bucket) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
  } else {
    bucket.count++;
  }
}

/** Forget a key (e.g. after a successful login). */
export function resetKey(key: string): void {
  buckets.delete(key);
}

/** Seconds until the bucket resets (for the Retry-After header). */
export function retryAfterSeconds(key: string): number {
  const bucket = activeBucket(key, Date.now());
  return bucket ? Math.max(1, Math.ceil((bucket.resetAt - Date.now()) / 1000)) : 1;
}

/**
 * Best-effort client IP. Returns `null` when no proxy header is present —
 * callers must then SKIP per-IP limiting instead of putting every unknown
 * client into one shared "unknown" bucket (which would lock everybody out).
 */
export function getClientIp(request: Request): string | null {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0].trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip")?.trim() || null;
}
