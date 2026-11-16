import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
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
  const session = await auth();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json().catch(() => ({}));
    const parsed = noteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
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
          actorEmail: session.user?.email || null,
        },
      });
    });

    return NextResponse.json(event);
  } catch (error) {
    console.error("Failed to add order note:", error);
    return NextResponse.json({ error: "Failed to add note" }, { status: 500 });
  }
}
