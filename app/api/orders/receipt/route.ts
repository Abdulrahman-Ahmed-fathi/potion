import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyReceiptToken } from "@/lib/receipt-token";
import { formatDeliveryRange } from "@/lib/shipping-types";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

// 30 requests per minute per IP; generous for a receipt page.
const RECEIPT_WINDOW_MS = 60_000;
const RECEIPT_MAX = 30;

function maskPhone(phone: string): string {
  if (phone.length <= 4) return "****";
  return "****" + phone.slice(-4);
}

function maskEmail(email: string): string {
  const atIdx = email.indexOf("@");
  if (atIdx <= 0) return "****";
  return email[0] + "***" + email.slice(atIdx);
}

export async function GET(request: NextRequest) {
  // Rate limit per client IP — receipt tokens are one-time-use in spirit but
  // can be re-requested; a scraper should not be able to brute-force them.
  const ip = getClientIp(request);
  if (ip && !checkRateLimit(`receipt:${ip}`, RECEIPT_MAX, RECEIPT_WINDOW_MS)) {
    return NextResponse.json(
      { error: "Too many requests. Please slow down." },
      { status: 429, headers: { "Cache-Control": "no-store", "Retry-After": "60" } }
    );
  }

  try {
    const params = request.nextUrl.searchParams;
    const orderNumber = params.get("order")?.trim().toUpperCase();
    const token = params.get("t")?.trim();

    if (!orderNumber || !token) {
      return NextResponse.json(
        { error: "Missing parameters" },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }

    if (!verifyReceiptToken(token, orderNumber)) {
      return NextResponse.json(
        { error: "Invalid or expired receipt link" },
        { status: 401, headers: { "Cache-Control": "no-store" } }
      );
    }

    const order = await prisma.order.findUnique({
      where: { orderNumber },
      select: {
        orderNumber: true,
        locale: true,
        status: true,
        confirmationStatus: true,
        lastEmailStatus: true,
        subtotal: true,
        discount: true,
        total: true,
        shippingFee: true,
        courierName: true,
        trackingNumber: true,
        shippedAt: true,
        governorate: true,
        city: true,
        phone: true,
        email: true,
        createdAt: true,
        items: {
          select: {
            id: true,
            name: true,
            nameAr: true,
            size: true,
            quantity: true,
            price: true,
            bundleItemsSnapshot: true,
          },
        },
      },
    });

    if (!order) {
      return NextResponse.json(
        { error: "Order not found" },
        { status: 404, headers: { "Cache-Control": "no-store" } }
      );
    }

    const shippingRate = await prisma.shippingRate.findUnique({
      where: { governorate: order.governorate },
      select: { minDays: true, maxDays: true, isActive: true },
    });
    const deliveryEstimate = shippingRate?.isActive
      ? formatDeliveryRange(shippingRate.minDays, shippingRate.maxDays)
      : null;

    const amountDue =
      order.total + (order.shippingFee ?? 0) - (order.discount ?? 0);

    return NextResponse.json(
      {
        orderNumber: order.orderNumber,
        status: order.status,
        confirmationStatus: order.confirmationStatus,
        lastEmailStatus: order.lastEmailStatus,
        subtotal: order.subtotal,
        discount: order.discount,
        deliveryFee: order.shippingFee,
        deliveryEstimate,
        courierName: order.courierName,
        trackingNumber: order.trackingNumber,
        shippedAt: order.shippedAt,
        amountDue,
        governorate: order.governorate,
        city: order.city,
        maskedPhone: maskPhone(order.phone),
        maskedEmail: maskEmail(order.email),
        createdAt: order.createdAt,
        items: order.items,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      { error: "Failed to load receipt" },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
