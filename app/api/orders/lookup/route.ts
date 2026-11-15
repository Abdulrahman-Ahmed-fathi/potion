import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    // Order numbers are stored upper-case; customers type them in any case.
    const orderNumber = request.nextUrl.searchParams
      .get("orderNumber")
      ?.trim()
      .toUpperCase();
    if (!orderNumber) {
      return NextResponse.json({ error: "Order number required" }, { status: 400 });
    }

    const order = await prisma.order.findUnique({
      where: { orderNumber },
      select: {
        orderNumber: true,
        status: true,
        total: true,
        shippingFee: true,
        createdAt: true,
        items: {
          select: { name: true, size: true, quantity: true, price: true, bundleItemsSnapshot: true },
        },
      },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    return NextResponse.json(order);
  } catch {
    return NextResponse.json({ error: "Lookup failed" }, { status: 500 });
  }
}