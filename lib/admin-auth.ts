import { NextResponse } from "next/server";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import type { AdminRole } from "@prisma/client";

export interface VerifiedAdminUser {
  id: string;
  email: string;
  role: AdminRole;
  isActive: boolean;
  locale: string;
  tokenVersion: number;
  mustChangePassword: boolean;
  lastLoginAt: Date | null;
}

const CACHE_TTL_MS = 30_000;

interface CacheEntry {
  user: VerifiedAdminUser | null;
  expiresAt: number;
}

const userCache = new Map<string, CacheEntry>();

export function invalidateAdminUserCache(userId: string): void {
  userCache.delete(userId);
}

export function clearAdminUserCache(): void {
  userCache.clear();
}

async function fetchAdminUser(userId: string): Promise<VerifiedAdminUser | null> {
  const now = Date.now();
  const cached = userCache.get(userId);
  if (cached && cached.expiresAt > now) {
    return cached.user;
  }

  const user = await prisma.adminUser.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      role: true,
      isActive: true,
      locale: true,
      tokenVersion: true,
      mustChangePassword: true,
      lastLoginAt: true,
    },
  });

  userCache.set(userId, { user, expiresAt: now + CACHE_TTL_MS });
  return user;
}

export async function verifySessionAgainstDb(
  session: { user?: { id?: string; tokenVersion?: number } } | null,
  loader: (id: string) => Promise<VerifiedAdminUser | null> = fetchAdminUser
): Promise<VerifiedAdminUser | null> {
  const userId = session?.user?.id;
  if (!userId) return null;

  const dbUser = await loader(userId);
  if (!dbUser || !dbUser.isActive) return null;

  const sessionTokenVersion =
    typeof session.user?.tokenVersion === "number" ? session.user.tokenVersion : 0;
  if (dbUser.tokenVersion !== sessionTokenVersion) return null;

  return dbUser;
}

export type AdminAuthResult =
  | { ok: true; user: VerifiedAdminUser }
  | { ok: false; response: NextResponse };

export interface RequireAdminOptions {
  allowMustChangePassword?: boolean;
}

/**
 * Verifies the session and checks the database (30s cache) that the user
 * is active and their tokenVersion still matches. Returns 401 if not.
 * Returns 403 PASSWORD_CHANGE_REQUIRED if mustChangePassword is true and not allowed.
 */
export async function requireAdmin(
  options: RequireAdminOptions = {}
): Promise<AdminAuthResult> {
  const session = await auth();
  const user = await verifySessionAgainstDb(
    session as { user?: { id?: string; tokenVersion?: number } } | null
  );
  if (!user) {
    return {
      ok: false,
      response: NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 }),
    };
  }
  if (user.mustChangePassword && !options.allowMustChangePassword) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "PASSWORD_CHANGE_REQUIRED", code: "PASSWORD_CHANGE_REQUIRED" },
        { status: 403 }
      ),
    };
  }
  return { ok: true, user };
}

/**
 * Verifies the admin session AND enforces the required role (e.g. "OWNER").
 * Returns 401 if unauthenticated/disabled/stale token, or 403 if wrong role.
 */
export async function requireRole(
  role: AdminRole,
  options: RequireAdminOptions = {}
): Promise<AdminAuthResult> {
  const result = await requireAdmin(options);
  if (!result.ok) return result;
  if (result.user.role !== role) {
    return {
      ok: false,
      response: NextResponse.json({ error: "FORBIDDEN" }, { status: 403 }),
    };
  }
  return result;
}

/** Server Component page guard: redirects to /login if unauthenticated/disabled/stale. */
export async function requireAdminPage(
  options: RequireAdminOptions = {}
): Promise<VerifiedAdminUser> {
  const session = await auth();
  const user = await verifySessionAgainstDb(
    session as { user?: { id?: string; tokenVersion?: number } } | null
  );
  if (!user) {
    redirect("/login");
  }
  if (user.mustChangePassword && !options.allowMustChangePassword) {
    redirect("/admin/profile");
  }
  return user;
}

/** Server Component page guard for OWNER-only pages: redirects STAFF to /admin. */
export async function requireRolePage(role: AdminRole): Promise<VerifiedAdminUser> {
  const user = await requireAdminPage();
  if (user.role !== role) {
    redirect("/admin");
  }
  return user;
}
