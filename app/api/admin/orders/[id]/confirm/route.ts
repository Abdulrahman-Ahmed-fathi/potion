import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { revalidateAdminBadges } from "@/lib/revalidate";
import { dispatchStatusEmailAfterCommit } from "@/lib/email/status-dispatch";

export const dynamic = "force-dynamic";

export async function POST(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;
  const adminUser = guard.user;

  try {
    const order = await prisma.order.findUnique({
      where: { id: params.id },
      select: { id: true, status: true, confirmationStatus: true },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const { updated, statusTransitioned } = await prisma.$transaction(async (tx) => {
      // If currently PENDING, atomically advance status to CONFIRMED
      const nextStatus = order.status === "PENDING" ? "CONFIRMED" : order.status;

      const changed = await tx.order.updateMany({
        where: { id: params.id, status: order.status },
        data: {
          confirmationStatus: "CONFIRMED",
          confirmedAt: new Date(),
          status: nextStatus,
        },
      });

      if (changed.count !== 1) {
        return { updated: null, statusTransitioned: false };
      }

      await tx.orderEvent.create({
        data: {
          orderId: params.id,
          type: "CONFIRMATION",
          message: "i18n.admin.events.confirmedByPhone",
          actorEmail: adminUser.email || null,
        },
      });

      const transitioned = nextStatus === "CONFIRMED" && order.status === "PENDING";
      if (transitioned) {
        await tx.orderEvent.create({
          data: {
            orderId: params.id,
            type: "STATUS_CHANGE",
            message: "i18n.admin.events.statusChanged",
            meta: JSON.stringify({ from: "PENDING", to: "CONFIRMED" }),
            actorEmail: adminUser.email || null,
          },
        });
      }

      const fresh = await tx.order.findUniqueOrThrow({ where: { id: params.id } });
      return { updated: fresh, statusTransitioned: transitioned };
    });

    if (!updated) {
      return NextResponse.json(
        { error: "Order was modified by another request. Please refresh." },
        { status: 409 }
      );
    }

    revalidateAdminBadges();

    const finalOrder = statusTransitioned
      ? await dispatchStatusEmailAfterCommit(updated, "CONFIRMED", adminUser.email)
      : updated;

    return NextResponse.json(finalOrder);
  } catch (error) {
    console.error("Order confirmation failed:", error);
    return NextResponse.json({ error: "Failed to confirm order" }, { status: 500 });
  }
}
