import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

export const dynamic = "force-dynamic";

const paymentSchema = z.object({
  amount: z.number().positive().optional(),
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
    const parsed = paymentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid payment amount" }, { status: 400 });
    }

    const order = await prisma.order.findUnique({
      where: { id: params.id },
      select: { id: true, total: true, shippingFee: true, discount: true, paymentStatus: true },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const defaultDue = order.total + (order.shippingFee ?? 0) - (order.discount ?? 0);
    const collectedAmount = parsed.data.amount ?? defaultDue;

    const updated = await prisma.$transaction(async (tx) => {
      const res = await tx.order.update({
        where: { id: params.id },
        data: {
          paymentStatus: "COLLECTED",
          paymentCollectedAt: new Date(),
          paymentCollectedAmount: collectedAmount,
        },
      });

      await tx.orderEvent.create({
        data: {
          orderId: params.id,
          type: "PAYMENT",
          message: "i18n.admin.events.paymentCollected",
          meta: JSON.stringify({ amount: collectedAmount.toFixed(2) }),
          actorEmail: adminUser.email || null,
        },
      });

      return res;
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("Failed to mark payment collected:", error);
    return NextResponse.json({ error: "Failed to mark payment" }, { status: 500 });
  }
}
