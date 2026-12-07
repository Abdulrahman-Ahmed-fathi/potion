import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { requireAdmin, requireRole } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { revalidateAdminBadges } from "@/lib/revalidate";
import { logActivity } from "@/lib/activity-log";

const updateSchema = z.object({
  id: z.string().min(1),
  isRead: z.boolean().optional(),
  status: z.enum(["NEW", "REPLIED", "ARCHIVED"]).optional(),
});

const deleteSchema = z.object({
  id: z.string().min(1),
});

export async function GET(request: NextRequest) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  try {
    const statusParam = request.nextUrl.searchParams.get("status")?.trim().toUpperCase();
    const search = (
      request.nextUrl.searchParams.get("q") ||
      request.nextUrl.searchParams.get("search") ||
      ""
    ).trim();

    const where: Prisma.ContactMessageWhereInput = {};
    if (statusParam === "NEW" || statusParam === "REPLIED" || statusParam === "ARCHIVED") {
      where.status = statusParam;
    }
    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { email: { contains: search, mode: "insensitive" } },
        { message: { contains: search, mode: "insensitive" } },
      ];
    }

    const messages = await prisma.contactMessage.findMany({
      where,
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(messages);
  } catch {
    return NextResponse.json({ error: "Failed to fetch messages" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;
  const adminUser = guard.user;

  try {
    const parsed = updateSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid data" }, { status: 400 });
    }

    const { id, status, isRead } = parsed.data;
    const nextData: Prisma.ContactMessageUpdateInput = {};
    if (status !== undefined) {
      nextData.status = status;
      nextData.isRead = status !== "NEW";
    }
    if (isRead !== undefined) {
      nextData.isRead = isRead;
    }

    const message = await prisma.contactMessage.update({
      where: { id },
      data: nextData,
    });
    revalidateAdminBadges();
    if (status !== undefined) {
      await logActivity({
        actorId: adminUser.id,
        actorEmail: adminUser.email,
        action: "MESSAGE_STATUS_UPDATED",
        entityType: "ContactMessage",
        entityId: id,
        summary: `Updated contact message ${id} status to ${status}`,
      });
    }
    return NextResponse.json(message);
  } catch {
    return NextResponse.json({ error: "Failed to update message" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const guard = await requireRole("OWNER");
  if (!guard.ok) return guard.response;
  const adminUser = guard.user;

  try {
    const parsed = deleteSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid data" }, { status: 400 });
    }

    await prisma.contactMessage.delete({ where: { id: parsed.data.id } });
    revalidateAdminBadges();
    await logActivity({
      actorId: adminUser.id,
      actorEmail: adminUser.email,
      action: "MESSAGE_DELETED",
      entityType: "ContactMessage",
      entityId: parsed.data.id,
      summary: `Deleted contact message ${parsed.data.id}`,
    });
    return NextResponse.json({ deleted: true });
  } catch {
    return NextResponse.json({ error: "Failed to delete message" }, { status: 500 });
  }
}
