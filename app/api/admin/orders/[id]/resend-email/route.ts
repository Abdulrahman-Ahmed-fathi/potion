import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { sendOrderEmails, sendOrderStatusEmail } from "@/lib/email";
import { STATUS_EMAIL_TRIGGERS } from "@/lib/orders-helpers";
import { getSiteSettings } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;
  const adminUser = guard.user;

  // Rate limit: at most 3 resends per minute per order
  if (!checkRateLimit(`resend-email:${params.id}`, 3, 60000)) {
    return NextResponse.json(
      { error: "Too many email requests for this order. Please wait a minute." },
      { status: 429 }
    );
  }

  try {
    const order = await prisma.order.findUnique({
      where: { id: params.id },
      include: {
        items: {
          include: { product: true },
        },
      },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const body = await request.json().catch(() => ({}));
    const requestedType =
      body && typeof body === "object" && "type" in body
        ? (body as { type?: string }).type
        : undefined;
    const useStatusEmail =
      requestedType === "status" ||
      (requestedType !== "confirmation" && STATUS_EMAIL_TRIGGERS.has(order.status));

    const settings = await getSiteSettings();
    let emailStatus: "sent" | "logged" | "failed" = "sent";
    try {
      if (useStatusEmail) {
        const res = await sendOrderStatusEmail(order, order.status, settings.storeName);
        emailStatus = res.status;
      } else {
        const res = await sendOrderEmails(order, settings.storeName);
        emailStatus = res.customerSent ? "sent" : "logged";
      }
    } catch (e) {
      console.error("[Email] Resend failed:", e);
      emailStatus = "failed";
    }

    await prisma.$transaction([
      prisma.orderEvent.create({
        data: {
          orderId: params.id,
          type: "EMAIL",
          message: useStatusEmail
            ? `Status email (${order.status}) manually resent: ${emailStatus}`
            : `Confirmation email manually resent: ${emailStatus}`,
          meta: JSON.stringify({
            emailStatus,
            type: useStatusEmail ? "status" : "confirmation",
            resentBy: adminUser.email,
          }),
          actorEmail: adminUser.email || null,
        },
      }),
      prisma.order.update({
        where: { id: params.id },
        data: { lastEmailStatus: emailStatus },
      }),
    ]);

    if (emailStatus === "failed") {
      return NextResponse.json(
        { error: "Failed to send email. Check SMTP settings." },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true, status: emailStatus });
  } catch (error) {
    console.error("Resend email failed:", error);
    return NextResponse.json({ error: "Failed to resend email" }, { status: 500 });
  }
}
