import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyReceiptToken } from "@/lib/receipt-token";

export const dynamic = "force-dynamic";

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
  try {
    const params = request.nextUrl.searchParams;
    const orderNumber = params.get("order")?.trim().toUpperCase();
    const token = params.get("t")?.trim();

    if (!orderNumber || !token) {
      return NextResponse.json({ error: "Missing parameters" }, { status: 400 });
    }

    if (!verifyReceiptToken(token, orderNumber)) {
      return NextResponse.json({ error: "Invalid or expired receipt link" }, { status: 401 });
    }

    const order = await prisma.order.findUnique({
      where: { orderNumber },
      select: {
        orderNumber: true,
        status: true,
        confirmationStatus: true,
        lastEmailStatus: true,
        subtotal: true,
        discount: true,
        total: true,
        shippingFee: true,
        governorate: true,
        city: true,
        phone: true,
        email: true,
        createdAt: true,
        items: {
          select: {
            id: true,
            name: true,
            size: true,
            quantity: true,
            price: true,
            bundleItemsSnapshot: true,
          },
        },
      },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const amountDue =
      order.total + (order.shippingFee ?? 0) - (order.discount ?? 0);

    return NextResponse.json({
      orderNumber: order.orderNumber,
      status: order.status,
      confirmationStatus: order.confirmationStatus,
      lastEmailStatus: order.lastEmailStatus,
      subtotal: order.subtotal,
      discount: order.discount,
      deliveryFee: order.shippingFee,
      amountDue,
      governorate: order.governorate,
      city: order.city,
      maskedPhone: maskPhone(order.phone),
      maskedEmail: maskEmail(order.email),
      createdAt: order.createdAt,
      items: order.items,
    });
  } catch {
    return NextResponse.json({ error: "Failed to load receipt" }, { status: 500 });
  }
}
