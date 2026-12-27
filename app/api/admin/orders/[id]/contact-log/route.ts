import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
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
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;
  const adminUser = guard.user;

  try {
    const body = await request.json().catch(() => ({}));
    const parsed = contactSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "ORDER_CONTACT_LOG_INVALID" }, { status: 400 });
    }

    const { result, notes } = parsed.data;

    const messageKey = notes
      ? "i18n.admin.events.contactLoggedWithNote"
      : "i18n.admin.events.contactLogged";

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
          message: messageKey,
          meta: JSON.stringify({ result, ...(notes ? { notes } : {}) }),
          actorEmail: adminUser.email || null,
        },
      });
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("Failed to log customer contact:", error);
    return NextResponse.json({ error: "ORDER_CONTACT_LOG_FAILED" }, { status: 500 });
  }
}
