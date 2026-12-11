import "server-only";

/**
 * Prisma singleton for Next.js.
 *
 * Rules:
 *  - Read DATABASE_URL exactly as given — no URL rewriting or silent fallbacks.
 *  - Required DATABASE_URL parameters for Supabase Transaction Pooler (port 6543):
 *      ?pgbouncer=true&connection_limit=1   (serverless)
 *      ?pgbouncer=true&connection_limit=5   (long-running server)
 *  - DIRECT_URL is used only by Prisma Migrate (port 5432, session/direct).
 *  - Keep one PrismaClient on globalThis in both development and production.
 *  - Slow query logger in development.
 */

import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

const isDev = process.env.NODE_ENV === "development";

function assertPoolParams(): void {
  const raw = process.env.DATABASE_URL;
  if (!raw) return;
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return;
  }
  const isLocal = url.hostname === "localhost" || url.hostname === "127.0.0.1";
  if (isLocal) return;
  const missing: string[] = [];
  if (url.searchParams.get("pgbouncer") !== "true") missing.push("pgbouncer=true");
  if (!url.searchParams.has("connection_limit")) missing.push("connection_limit");
  if (missing.length > 0) {
    const msg =
      `[Prisma] DATABASE_URL is missing required pooler parameter(s): ${missing.join(", ")}. ` +
      "Set them explicitly in DATABASE_URL (e.g. ?pgbouncer=true&connection_limit=1 for serverless).";
    if (process.env.NODE_ENV === "production") {
      throw new Error(msg);
    }
    console.warn(msg);
  }
}

function createClient(): PrismaClient {
  assertPoolParams();

  const client = new PrismaClient({
    log: isDev
      ? [
          { emit: "event", level: "query" },
          { emit: "stdout", level: "error" },
          { emit: "stdout", level: "warn" },
        ]
      : ["error"],
  });

  if (isDev) {
    type QueryEvent = { query: string; duration: number; params: string };
    const emitter = client as unknown as {
      $on(event: "query", cb: (e: QueryEvent) => void): void;
    };

    const isRemoteDb =
      process.env.DATABASE_URL &&
      !process.env.DATABASE_URL.includes("localhost") &&
      !process.env.DATABASE_URL.includes("127.0.0.1");
    const defaultThreshold = isRemoteDb ? 1000 : 300;
    const slowThreshold = process.env.PRISMA_SLOW_QUERY_THRESHOLD_MS
      ? parseInt(process.env.PRISMA_SLOW_QUERY_THRESHOLD_MS, 10)
      : defaultThreshold;

    emitter.$on("query", (e: QueryEvent) => {
      if (e.duration >= slowThreshold) {
        console.warn(`[Prisma Slow Query] ${e.duration}ms: ${e.query}`);
      }
    });
  }

  return client;
}

export const prisma = globalForPrisma.prisma ?? createClient();

globalForPrisma.prisma = prisma;
