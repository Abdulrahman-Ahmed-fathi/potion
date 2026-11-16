import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

export const dynamic = "force-dynamic";

const contactSchema = z.object({
  result: z.enum(["ANSWERED", "NO_ANSWER", "BUSY", "WRONG_NUMBER"]),
  notes: z.string().optional(),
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
    const parsed = contactSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid contact log result" }, { status: 400 });
    }

    const { result, notes } = parsed.data;

    const labels: Record<string, string> = {
      ANSWERED: "Call answered",
      NO_ANSWER: "No answer",
      BUSY: "Line busy",
      WRONG_NUMBER: "Wrong number",
    };

    const logMessage = notes
      ? `${labels[result]}: ${notes}`
      : labels[result];

    const updated = await prisma.$transaction(async (tx) => {
      // If no answer or wrong number, update confirmationStatus
      const updateData: Record<string, unknown> = {};
      if (result === "NO_ANSWER" || result === "BUSY") {
        updateData.confirmationStatus = "NO_ANSWER";
      }

      if (Object.keys(updateData).length > 0) {
        await tx.order.update({
          where: { id: params.id },
          data: updateData,
        });
      }

      return tx.orderEvent.create({
        data: {
          orderId: params.id,
          type: "CONTACT",
          message: logMessage,
          meta: JSON.stringify({ result, notes: notes || null }),
          actorEmail: session.user?.email || null,
        },
      });
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("Failed to log customer contact:", error);
    return NextResponse.json({ error: "Failed to log contact" }, { status: 500 });
  }
}
