import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin, requireRole } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { revalidateAdminBadges } from "@/lib/revalidate";
import { logActivity } from "@/lib/activity-log";

const updateSchema = z.object({
  id: z.string().min(1),
  isRead: z.boolean().default(true),
});

const deleteSchema = z.object({
  id: z.string().min(1),
});

export async function GET() {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  try {
    const messages = await prisma.contactMessage.findMany({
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

  try {
    const parsed = updateSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid data" }, { status: 400 });
    }

    const message = await prisma.contactMessage.update({
      where: { id: parsed.data.id },
      data: { isRead: parsed.data.isRead },
    });
    revalidateAdminBadges();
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
