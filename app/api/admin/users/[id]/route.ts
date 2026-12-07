import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireRole, invalidateAdminUserCache } from "@/lib/admin-auth";
import { validateAdminUserMutation } from "@/lib/admin-users";
import { prisma } from "@/lib/prisma";
import { logActivity } from "@/lib/activity-log";

const patchUserSchema = z.object({
  role: z.enum(["OWNER", "STAFF"]).optional(),
  isActive: z.boolean().optional(),
});

class MutationRuleError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const guard = await requireRole("OWNER");
  if (!guard.ok) return guard.response;
  const adminUser = guard.user;

  try {
    const body = await request.json();
    const parsed = patchUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }

    const updated = await prisma.$transaction(async (tx) => {
      // Lock active OWNER rows so concurrent requests cannot race past the last-owner check
      const lockedOwners = await tx.$queryRaw<Array<{ id: string }>>`
        SELECT id FROM "AdminUser"
        WHERE "role" = 'OWNER'::"AdminRole" AND "isActive" = true
        FOR UPDATE
      `;

      const target = await tx.adminUser.findUnique({
        where: { id: params.id },
        select: { id: true, email: true, role: true, isActive: true },
      });
      if (!target) {
        throw new MutationRuleError("Admin user not found", 404);
      }

      const ruleError = validateAdminUserMutation({
        actorId: adminUser.id,
        targetUser: target,
        nextIsActive: parsed.data.isActive,
        nextRole: parsed.data.role,
        activeOwnerCount: lockedOwners.length,
      });
      if (ruleError) {
        throw new MutationRuleError(ruleError, 400);
      }

      const shouldBumpToken =
        parsed.data.isActive === false ||
        (parsed.data.role !== undefined && parsed.data.role !== target.role);

      return tx.adminUser.update({
        where: { id: target.id },
        data: {
          ...(parsed.data.role !== undefined ? { role: parsed.data.role } : {}),
          ...(parsed.data.isActive !== undefined ? { isActive: parsed.data.isActive } : {}),
          ...(shouldBumpToken ? { tokenVersion: { increment: 1 } } : {}),
        },
        select: {
          id: true,
          email: true,
          role: true,
          isActive: true,
          locale: true,
          mustChangePassword: true,
          createdAt: true,
          lastLoginAt: true,
        },
      });
    });

    invalidateAdminUserCache(updated.id);

    await logActivity({
      actorId: adminUser.id,
      actorEmail: adminUser.email,
      action: "ADMIN_USER_UPDATED",
      entityType: "AdminUser",
      entityId: updated.id,
      summary: `Updated ${updated.email} (role=${updated.role}, active=${updated.isActive})`,
      meta: parsed.data,
    });

    return NextResponse.json(updated);
  } catch (error) {
    if (error instanceof MutationRuleError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("Failed to update admin user:", error);
    return NextResponse.json({ error: "Failed to update admin user" }, { status: 500 });
  }
}
