import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function POST(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await auth();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const order = await prisma.order.findUnique({
      where: { id: params.id },
      select: { id: true, status: true, confirmationStatus: true },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const updated = await prisma.$transaction(async (tx) => {
      // If currently PENDING, also advance status to CONFIRMED
      const nextStatus = order.status === "PENDING" ? "CONFIRMED" : order.status;

      const res = await tx.order.update({
        where: { id: params.id },
        data: {
          confirmationStatus: "CONFIRMED",
          confirmedAt: new Date(),
          status: nextStatus,
        },
      });

      await tx.orderEvent.create({
        data: {
          orderId: params.id,
          type: "CONFIRMATION",
          message: "Order confirmed with customer",
          actorEmail: session.user?.email || null,
        },
      });

      if (nextStatus === "CONFIRMED" && order.status === "PENDING") {
        await tx.orderEvent.create({
          data: {
            orderId: params.id,
            type: "STATUS_CHANGE",
            message: "Status changed from PENDING to CONFIRMED",
            actorEmail: session.user?.email || null,
          },
        });
      }

      return res;
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("Order confirmation failed:", error);
    return NextResponse.json({ error: "Failed to confirm order" }, { status: 500 });
  }
}
