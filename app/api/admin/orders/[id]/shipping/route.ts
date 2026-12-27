import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

// null clears the fee (back to "to be confirmed").
const shippingSchema = z.object({
  shippingFee: z.number().min(0).max(100000).nullable(),
});

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;
  const adminUser = guard.user;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  const parsed = shippingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "ORDER_DELIVERY_FEE_INVALID" },
      { status: 400 }
    );
  }

  try {
    const order = await prisma.order.findUnique({
      where: { id: params.id },
      select: { status: true, shippingFee: true },
    });
    if (!order) {
      return NextResponse.json({ error: "ORDER_NOT_FOUND" }, { status: 404 });
    }
    if (order.status === "CANCELLED") {
      return NextResponse.json(
        { error: "ORDER_CANCELLED_DELIVERY_FEE" },
        { status: 409 }
      );
    }

    const fee =
      parsed.data.shippingFee === null
        ? null
        : Math.round(parsed.data.shippingFee * 100) / 100;

    const updated = await prisma.$transaction(async (tx) => {
      const ord = await tx.order.update({
        where: { id: params.id },
        data: { shippingFee: fee },
        select: { id: true, total: true, shippingFee: true },
      });

      await tx.orderEvent.create({
        data: {
          orderId: params.id,
          type: "FEE_CHANGE",
          message: fee !== null
            ? "i18n.admin.events.deliveryFeeChanged"
            : "i18n.admin.events.deliveryFeeCleared",
          meta: fee !== null ? JSON.stringify({ amount: fee.toFixed(2) }) : null,
          actorEmail: adminUser.email || null,
        },
      });

      return ord;
    });

    return NextResponse.json(updated);
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      return NextResponse.json({ error: "ORDER_NOT_FOUND" }, { status: 404 });
    }
    console.error("Shipping fee update failed:", error);
    return NextResponse.json({ error: "ORDER_DELIVERY_FEE_UPDATE_FAILED" }, { status: 500 });
  }
}
