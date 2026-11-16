import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { sendOrderEmails } from "@/lib/email";
import { getSiteSettings } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function POST(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await auth();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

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

    const settings = await getSiteSettings();
    let emailStatus = "sent";
    try {
      await sendOrderEmails(order, settings.storeName);
    } catch (e) {
      console.error("[Email] Resend failed:", e);
      emailStatus = "failed";
    }

    await prisma.$transaction([
      prisma.orderEvent.create({
        data: {
          orderId: params.id,
          type: "EMAIL",
          message: `Confirmation email manually resent: ${emailStatus}`,
          meta: JSON.stringify({ emailStatus, resentBy: session.user?.email }),
          actorEmail: session.user?.email || null,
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
