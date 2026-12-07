import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { requireRole } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { logActivity } from "@/lib/activity-log";

const createUserSchema = z.object({
  email: z.string().trim().email("Valid email is required").toLowerCase(),
  role: z.enum(["OWNER", "STAFF"]).default("STAFF"),
});

function generateTemporaryPassword(length = 14): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$";
  const bytes = crypto.randomBytes(length);
  let out = "";
  for (let i = 0; i < length; i++) {
    out += chars[bytes[i] % chars.length];
  }
  return out;
}

export async function GET() {
  const guard = await requireRole("OWNER");
  if (!guard.ok) return guard.response;

  const users = await prisma.adminUser.findMany({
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
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json(users);
}

export async function POST(request: NextRequest) {
  const guard = await requireRole("OWNER");
  if (!guard.ok) return guard.response;
  const adminUser = guard.user;

  try {
    const body = await request.json();
    const parsed = createUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }

    const existing = await prisma.adminUser.findUnique({
      where: { email: parsed.data.email },
      select: { id: true },
    });
    if (existing) {
      return NextResponse.json(
        { error: "An admin with this email already exists" },
        { status: 409 }
      );
    }

    const temporaryPassword = generateTemporaryPassword();
    const passwordHash = await bcrypt.hash(temporaryPassword, 12);

    const created = await prisma.adminUser.create({
      data: {
        email: parsed.data.email,
        password: passwordHash,
        role: parsed.data.role,
        isActive: true,
        mustChangePassword: true,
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

    await logActivity({
      actorId: adminUser.id,
      actorEmail: adminUser.email,
      action: "ADMIN_USER_CREATED",
      entityType: "AdminUser",
      entityId: created.id,
      summary: `Created ${created.role} account for ${created.email}`,
      meta: { role: created.role },
    });

    return NextResponse.json(
      { user: created, temporaryPassword },
      { status: 201 }
    );
  } catch (error) {
    console.error("Failed to create admin user:", error);
    return NextResponse.json({ error: "Failed to create admin user" }, { status: 500 });
  }
}
