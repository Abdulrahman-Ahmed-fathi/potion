/**
 * withDbRetry – retries transient Prisma/Neon errors on READ queries only.
 *
 * Retryable codes:
 *   P1001 – Can't reach database server
 *   P1002 – Database server timed out
 *   P1008 – Operations timed out
 *   P1017 – Server closed the connection (10054 / ConnectionReset)
 *   P2024 – Timed out fetching connection from pool
 *
 * Rules:
 *  - Maximum 2 retries (3 attempts total).
 *  - Exponential back-off: 500 ms → 1 500 ms.
 *  - NEVER called on write operations.
 *  - After all retries are exhausted, throws a typed DbRetryExhaustedError
 *    that route handlers map to HTTP 503.
 */

import { Prisma } from "@prisma/client";

const RETRYABLE_CODES = new Set([
  "P1001",
  "P1002",
  "P1008",
  "P1017",
  "P2024",
]);

const BACKOFF_MS = [500, 1500] as const;

export class DbRetryExhaustedError extends Error {
  constructor(cause: unknown) {
    super("Database temporarily unavailable. Please try again.");
    this.name = "DbRetryExhaustedError";
    this.cause = cause;
  }
}

function isRetryable(err: unknown): boolean {
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    return RETRYABLE_CODES.has(err.code);
  }
  // Also retry on initialisation errors (connection refused at boot)
  if (err instanceof Prisma.PrismaClientInitializationError) {
    return true;
  }
  return false;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function withDbRetry<T>(fn: () => Promise<T>): Promise<T> {
  let lastError: unknown;

  for (let attempt = 0; attempt <= BACKOFF_MS.length; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;

      if (!isRetryable(err)) {
        // Non-transient error — rethrow immediately.
        throw err;
      }

      const delay = BACKOFF_MS[attempt];
      if (delay === undefined) break; // All retries exhausted

      console.warn(
        `[db-retry] Attempt ${attempt + 1} failed (${
          err instanceof Prisma.PrismaClientKnownRequestError ? err.code : "init"
        }). Retrying in ${delay} ms…`
      );
      await sleep(delay);
    }
  }

  throw new DbRetryExhaustedError(lastError);
}

/** Convenience: return a 503 JSON Response when retries are exhausted. */
export function is503Error(err: unknown): err is DbRetryExhaustedError {
  return err instanceof DbRetryExhaustedError;
}
