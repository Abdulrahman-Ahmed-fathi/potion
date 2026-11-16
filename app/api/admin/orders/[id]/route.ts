import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(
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
      include: {
        items: {
          include: {
            product: {
              select: { id: true, name: true, imageUrl: true, slug: true },
            },
          },
        },
        events: {
          orderBy: { createdAt: "desc" },
        },
      },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    // Customer history & suggested shipping rate
    const [previousOrdersCount, shippingRate] = await Promise.all([
      prisma.order.count({
        where: { phone: order.phone, id: { not: order.id } },
      }),
      prisma.shippingRate.findUnique({
        where: { governorate: order.governorate },
      }),
    ]);

    const amountDue = order.total + (order.shippingFee ?? 0) - (order.discount ?? 0);
    const shippingFeeMissing = order.shippingFee === null || order.shippingFee === undefined;

    return NextResponse.json({
      ...order,
      amountDue,
      shippingFeeMissing,
      previousOrdersCount,
      suggestedShippingFee: shippingRate?.isActive ? shippingRate.fee : null,
    });
  } catch (error) {
    console.error("Failed to fetch order details:", error);
    return NextResponse.json({ error: "Failed to fetch order" }, { status: 500 });
  }
}
