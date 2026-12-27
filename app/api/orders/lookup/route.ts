import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const LOOKUP_MAX = 30;
const LOOKUP_WINDOW_MS = 60 * 1000; // 30 lookups per minute per IP

export async function GET(request: NextRequest) {
  // Rate limit: prevent enumeration
  const ip = getClientIp(request) ?? "unknown";
  if (!checkRateLimit(`lookup:${ip}`, LOOKUP_MAX, LOOKUP_WINDOW_MS)) {
    return NextResponse.json(
      { error: "RATE_LIMITED" },
      { status: 429 }
    );
  }

  try {
    // Order numbers are stored upper-case; customers type them in any case.
    const orderNumber = request.nextUrl.searchParams
      .get("orderNumber")
      ?.trim()
      .toUpperCase();
    if (!orderNumber) {
      return NextResponse.json({ error: "ORDER_NUMBER_REQUIRED" }, { status: 400 });
    }

    const order = await prisma.order.findUnique({
      where: { orderNumber },
      select: {
        orderNumber: true,
        status: true,
        total: true,
        shippingFee: true,
        courierName: true,
        trackingNumber: true,
        shippedAt: true,
        createdAt: true,
        items: {
          select: { name: true, nameAr: true, size: true, quantity: true, price: true, bundleItemsSnapshot: true },
        },
      },
    });

    if (!order) {
      return NextResponse.json({ error: "ORDER_NOT_FOUND" }, { status: 404 });
    }

    return NextResponse.json(order);
  } catch {
    return NextResponse.json({ error: "ORDER_LOOKUP_FAILED" }, { status: 500 });
  }
}
