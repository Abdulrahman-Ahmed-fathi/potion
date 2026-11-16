import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { auth } from "@/lib/auth";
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
  const session = await auth();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = shippingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Delivery fee must be a number between 0 and 100000" },
      { status: 400 }
    );
  }

  try {
    const order = await prisma.order.findUnique({
      where: { id: params.id },
      select: { status: true, shippingFee: true },
    });
    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }
    if (order.status === "CANCELLED") {
      return NextResponse.json(
        { error: "Cannot change the delivery fee of a cancelled order" },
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
          message:
            fee !== null
              ? `Delivery fee updated to ${fee.toFixed(2)} EGP`
              : "Delivery fee cleared (pending)",
          actorEmail: session.user?.email || null,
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
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }
    console.error("Shipping fee update failed:", error);
    return NextResponse.json({ error: "Failed to update delivery fee" }, { status: 500 });
  }
}
