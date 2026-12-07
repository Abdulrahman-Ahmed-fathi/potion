-- Phase 0: Add RateLimit table and enable Row-Level Security on all public tables.
-- Prisma connects with a privileged role (postgres/service role) that bypasses RLS,
-- while Supabase Data API (anon/authenticated) is blocked by default when no policies exist.

-- CreateTable
CREATE TABLE "RateLimit" (
    "key" TEXT NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 1,
    "resetAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RateLimit_pkey" PRIMARY KEY ("key")
);

-- CreateIndex
CREATE INDEX "RateLimit_resetAt_idx" ON "RateLimit"("resetAt");

-- Enable RLS on the new RateLimit table
ALTER TABLE "RateLimit" ENABLE ROW LEVEL SECURITY;

-- Enable RLS on every table in public schema (including existing tables and _prisma_migrations)
DO $$
DECLARE
    r RECORD;
BEGIN
    FOR r IN
        SELECT tablename
        FROM pg_tables
        WHERE schemaname = 'public'
    LOOP
        EXECUTE format('ALTER TABLE %I.%I ENABLE ROW LEVEL SECURITY;', 'public', r.tablename);
    END LOOP;
END $$;
