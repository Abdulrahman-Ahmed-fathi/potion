/**
 * Prisma singleton for Next.js.
 *
 * Rules:
 *  - Read DATABASE_URL exactly as given — no URL rewriting.
 *  - Keep one PrismaClient on globalThis in development to survive hot-reload.
 *  - In production, a new module = new client (serverless friendly).
 *  - Slow query logger in development (≥300 ms).
 *
 * Recommended DATABASE_URL parameters (set in .env):
 *   ?pgbouncer=true&connect_timeout=15&pool_timeout=20&connection_limit=5
 *
 * DIRECT_URL is used only by Prisma Migrate (set in prisma/schema.prisma via directUrl).
 */

import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

const isDev = process.env.NODE_ENV === "development";

function createClient(): PrismaClient {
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
    // Log slow queries to the console (development only).
    type QueryEvent = { query: string; duration: number; params: string };
    const emitter = client as unknown as {
      $on(event: "query", cb: (e: QueryEvent) => void): void;
    };
    emitter.$on("query", (e: QueryEvent) => {
      if (e.duration >= 300) {
        console.warn(`[Prisma Slow Query] ${e.duration}ms: ${e.query}`);
      }
    });
  }

  return client;
}

export const prisma =
  globalForPrisma.prisma ?? createClient();

if (isDev) globalForPrisma.prisma = prisma;
