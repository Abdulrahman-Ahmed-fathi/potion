import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

export const dynamic = "force-dynamic";

const noteSchema = z.object({
  note: z.string().trim().min(1, "Note cannot be empty").max(2000),
});

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;
  const adminUser = guard.user;

  try {
    const body = await request.json().catch(() => ({}));
    const parsed = noteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "INVALID_DATA", details: parsed.error.flatten() }, { status: 400 });
    }

    const { note } = parsed.data;

    const event = await prisma.$transaction(async (tx) => {
      await tx.order.update({
        where: { id: params.id },
        data: { adminNote: note },
      });

      return tx.orderEvent.create({
        data: {
          orderId: params.id,
          type: "NOTE",
          message: note,
          actorEmail: adminUser.email || null,
        },
      });
    });

    return NextResponse.json(event);
  } catch (error) {
    console.error("Failed to add order note:", error);
    return NextResponse.json({ error: "ORDER_NOTE_FAILED" }, { status: 500 });
  }
}
