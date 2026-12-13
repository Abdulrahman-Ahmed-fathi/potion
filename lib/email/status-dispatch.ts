import type { Order, OrderItem, Product } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getSiteSettings } from "@/lib/data";
import { shouldSendStatusEmail } from "@/lib/orders-helpers";
import { sendOrderStatusEmail } from "@/lib/email/sender";

type OrderForStatusEmail = Order & {
  items?: (OrderItem & { product?: Product })[];
};

/**
 * Dispatches a customer status email after the order-status transaction commits,
 * and records an EMAIL OrderEvent + lastEmailStatus.
 * Never throws or rolls back the status change.
 */
export async function dispatchStatusEmailAfterCommit<T extends OrderForStatusEmail>(
  order: T,
  newStatus: string,
  actorEmail?: string | null
): Promise<T> {
  try {
    const settings = await getSiteSettings();
    if (!shouldSendStatusEmail(newStatus, settings.sendStatusEmails ?? true)) {
      return order;
    }

    let emailStatus: "sent" | "logged" | "failed" = "failed";
    try {
      const res = await sendOrderStatusEmail(order, newStatus, settings.storeName);
      emailStatus = res.status;
    } catch (emailErr) {
      console.error("[Email] Status email threw unexpectedly:", emailErr);
      emailStatus = "failed";
    }

    await prisma.$transaction([
      prisma.orderEvent.create({
        data: {
          orderId: order.id,
          type: "EMAIL",
          message: `Status update email (${newStatus}): ${emailStatus}`,
          meta: JSON.stringify({ status: newStatus, emailStatus }),
          actorEmail: actorEmail || null,
        },
      }),
      prisma.order.update({
        where: { id: order.id },
        data: { lastEmailStatus: emailStatus },
      }),
    ]);

    return { ...order, lastEmailStatus: emailStatus };
  } catch (postCommitErr) {
    console.error("[Order Status] Post-commit email logging failed:", postCommitErr);
    return order;
  }
}
