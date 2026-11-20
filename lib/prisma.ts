import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function getDatabaseUrl(): string | undefined {
  let url = process.env.DATABASE_URL || process.env.DIRECT_URL;
  if (!url) return undefined;

  // If using Neon without the pooler, upgrade to the pooled host for application queries.
  // Neon pooled hosts route through PgBouncer, preventing PostgreSQL connection resets (OS error 10054)
  // and connection pool exhaustion when multiple worker threads or requests run concurrently.
  if (url.includes("neon.tech") && !url.includes("-pooler")) {
    try {
      const parsed = new URL(url);
      if (!parsed.hostname.includes("-pooler")) {
        const parts = parsed.hostname.split(".");
        parts[0] = `${parts[0]}-pooler`;
        parsed.hostname = parts.join(".");
        url = parsed.toString();
      }
    } catch {
      // Keep original url if not parseable
    }
  }

  if (url.includes("pool_timeout")) return url;
  const separator = url.includes("?") ? "&" : "?";
  return `${url}${separator}connection_limit=10&connect_timeout=30&pool_timeout=30`;
}

const dbUrl = getDatabaseUrl();

const isDev = process.env.NODE_ENV === "development";

export const prisma =
  globalForPrisma.prisma ??
  (() => {
    const client = new PrismaClient({
      log: isDev
        ? [
            { emit: "event", level: "query" },
            { emit: "stdout", level: "error" },
            { emit: "stdout", level: "warn" },
          ]
        : ["error"],
      ...(dbUrl ? { datasources: { db: { url: dbUrl } } } : {}),
    });

    if (isDev) {
      // Development-only query logging for queries taking over 300 ms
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
  })();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
