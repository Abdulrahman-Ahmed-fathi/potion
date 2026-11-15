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

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
    ...(dbUrl ? { datasources: { db: { url: dbUrl } } } : {}),
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
