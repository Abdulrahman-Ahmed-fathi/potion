import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { requireAdmin, invalidateAdminUserCache } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { logActivity } from "@/lib/activity-log";
import {
  dbRetryAfterSeconds,
  isDbRateLimited,
  recordDbHit,
  resetDbRateLimit,
} from "@/lib/rate-limit-db";

const PW_GUESS_MAX = 5;
const PW_GUESS_WINDOW_MS = 15 * 60 * 1000;

const profilePatchSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("locale"),
    locale: z.enum(["ar", "en"]),
  }),
  z.object({
    action: z.literal("password"),
    currentPassword: z.string().min(1, "Current password is required"),
    newPassword: z.string().min(10, "New password must be at least 10 characters"),
  }),
]);

export async function GET() {
  const guard = await requireAdmin({ allowMustChangePassword: true });
  if (!guard.ok) return guard.response;

  return NextResponse.json({
    id: guard.user.id,
    email: guard.user.email,
    role: guard.user.role,
    locale: guard.user.locale,
    mustChangePassword: guard.user.mustChangePassword,
    lastLoginAt: guard.user.lastLoginAt,
  });
}

export async function PATCH(request: NextRequest) {
  const guard = await requireAdmin({ allowMustChangePassword: true });
  if (!guard.ok) return guard.response;
  const adminUser = guard.user;

  try {
    const body = await request.json();
    const parsed = profilePatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }

    if (parsed.data.action === "locale") {
      const updated = await prisma.adminUser.update({
        where: { id: adminUser.id },
        data: { locale: parsed.data.locale },
        select: { locale: true },
      });
      invalidateAdminUserCache(adminUser.id);
      await logActivity({
        actorId: adminUser.id,
        actorEmail: adminUser.email,
        action: "PROFILE_LOCALE_UPDATED",
        entityType: "AdminUser",
        entityId: adminUser.id,
        summary: `Changed dashboard language to ${updated.locale}`,
      });

      const res = NextResponse.json({ ok: true, locale: updated.locale });
      res.cookies.set("ADMIN_LOCALE", updated.locale, {
        path: "/",
        maxAge: 31536000,
        sameSite: "lax",
      });
      return res;
    }

    const rateKey = `profile-pw:${adminUser.id}`;
    if (await isDbRateLimited(rateKey, PW_GUESS_MAX)) {
      const retryAfter = await dbRetryAfterSeconds(rateKey);
      return NextResponse.json(
        { error: "Too many incorrect password attempts. Please try again later." },
        { status: 429, headers: { "Retry-After": String(retryAfter) } }
      );
    }

    const dbUser = await prisma.adminUser.findUnique({
      where: { id: adminUser.id },
      select: { id: true, password: true },
    });
    if (!dbUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const valid = await bcrypt.compare(parsed.data.currentPassword, dbUser.password);
    if (!valid) {
      await recordDbHit(rateKey, PW_GUESS_WINDOW_MS);
      return NextResponse.json({ error: "Current password is incorrect" }, { status: 400 });
    }

    await resetDbRateLimit(rateKey);

    const passwordHash = await bcrypt.hash(parsed.data.newPassword, 12);
    const updated = await prisma.adminUser.update({
      where: { id: adminUser.id },
      data: {
        password: passwordHash,
        tokenVersion: { increment: 1 },
        mustChangePassword: false,
      },
      select: { tokenVersion: true, mustChangePassword: true },
    });
    invalidateAdminUserCache(adminUser.id);

    await logActivity({
      actorId: adminUser.id,
      actorEmail: adminUser.email,
      action: "PASSWORD_CHANGED",
      entityType: "AdminUser",
      entityId: adminUser.id,
      summary: "Changed account password (invalidated other sessions)",
    });

    return NextResponse.json({
      ok: true,
      tokenVersion: updated.tokenVersion,
      mustChangePassword: updated.mustChangePassword,
    });
  } catch (error) {
    console.error("Profile update failed:", error);
    return NextResponse.json({ error: "Failed to update profile" }, { status: 500 });
  }
}
