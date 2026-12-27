import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { revalidateStock, revalidateAdminBadges } from "@/lib/revalidate";
import { syncProductStock, recordStockEvent } from "@/lib/inventory";
import { parseBundleSnapshot } from "@/lib/bundle";
import { isValidTransition, type OrderStatus } from "@/lib/order-transitions";
import { courierNameSchema, trackingNumberSchema } from "@/lib/orders-helpers";
import { dispatchStatusEmailAfterCommit } from "@/lib/email/status-dispatch";
import { z } from "zod";

const statusSchema = z.object({
  status: z.enum([
    "PENDING",
    "CONFIRMED",
    "PROCESSING",
    "SHIPPED",
    "DELIVERED",
    "CANCELLED",
  ]),
  courierName: courierNameSchema,
  trackingNumber: trackingNumberSchema,
});

class OrderConflictError extends Error {
  status: 409 | 422;

  constructor(message: string, status: 409 | 422) {
    super(message);
    this.status = status;
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;
  const adminUser = guard.user;

  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "INVALID_REQUEST" }, { status: 400 });
    }
    const parsed = statusSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "ORDER_STATUS_INVALID" }, { status: 400 });
    }
    const newStatus = parsed.data.status as OrderStatus;
    const courierName = parsed.data.courierName || null;
    const trackingNumber = parsed.data.trackingNumber || null;
    let statusChanged = false;

    const order = await prisma.$transaction(async (tx) => {
      const existing = await tx.order.findUnique({
        where: { id: params.id },
        include: { items: true },
      });
      if (!existing) return null;

      // Nothing to do
      if (existing.status === newStatus) return existing;
      statusChanged = true;

      // Enforce status transition table
      const fromStatus = existing.status as OrderStatus;
      if (!isValidTransition(fromStatus, newStatus)) {
        throw new OrderConflictError(
          `Cannot transition order from ${fromStatus} to ${newStatus}.`,
          422
        );
      }

      const wasCancelled = existing.status === "CANCELLED";
      const isCancelling = newStatus === "CANCELLED";

      if (isCancelling && existing.status === "DELIVERED") {
        throw new OrderConflictError(
          "A delivered order cannot be cancelled.",
          422
        );
      }

      // Prepare updates
      const updateData: Record<string, unknown> = { status: newStatus };

      if (newStatus === "SHIPPED") {
        updateData.shippedAt = existing.shippedAt ?? new Date();
        if (courierName !== null) updateData.courierName = courierName;
        if (trackingNumber !== null) updateData.trackingNumber = trackingNumber;
      }

      if (newStatus === "CONFIRMED") {
        // Phone confirmation must be recorded as CONFIRMED before the order can be confirmed.
        if (existing.confirmationStatus !== "CONFIRMED") {
          throw new OrderConflictError(
            "Phone confirmation must be recorded before confirming the order.",
            422
          );
        }
        updateData.confirmationStatus = "CONFIRMED";
        updateData.confirmedAt = new Date();
      }

      // If marking DELIVERED, automatically collect payment if pending
      let paymentWasMarked = false;
      const amountToCollect = existing.total + (existing.shippingFee ?? 0) - (existing.discount ?? 0);
      if (newStatus === "DELIVERED" && existing.paymentStatus !== "COLLECTED") {
        updateData.paymentStatus = "COLLECTED";
        updateData.paymentCollectedAt = new Date();
        updateData.paymentCollectedAmount = amountToCollect;
        paymentWasMarked = true;
      }

      // Compare-and-set: only one request can win this transition
      const changed = await tx.order.updateMany({
        where: { id: params.id, status: existing.status },
        data: updateData,
      });
      if (changed.count !== 1) {
        throw new OrderConflictError(
          "This order was just changed by someone else. Refresh the page and try again.",
          409
        );
      }

      // Record OrderEvent for status change
      await tx.orderEvent.create({
        data: {
          orderId: params.id,
          type: "STATUS_CHANGE",
          message: "i18n.admin.events.statusChanged",
          meta: JSON.stringify({ from: existing.status, to: newStatus }),
          actorEmail: adminUser.email || null,
        },
      });

      if (newStatus === "SHIPPED" && (courierName || trackingNumber)) {
        await tx.orderEvent.create({
          data: {
            orderId: params.id,
            type: "NOTE",
            message: "i18n.admin.events.shippedDetails",
            meta: JSON.stringify({ courier: courierName || "—", trackingNumber: trackingNumber || "—" }),
            actorEmail: adminUser.email || null,
          },
        });
      }

      if (paymentWasMarked) {
        await tx.orderEvent.create({
          data: {
            orderId: params.id,
            type: "PAYMENT",
            message: "i18n.admin.events.paymentCollectedDelivery",
            meta: JSON.stringify({ amount: amountToCollect.toFixed(2) }),
            actorEmail: adminUser.email || null,
          },
        });
      }

      const touchesStock = isCancelling || wasCancelled;
      if (touchesStock) {
        const productIds = new Set<string>();

        for (const item of existing.items) {
          productIds.add(item.productId);

          // Bundle items stock restoration / re-reservation
          if (item.bundleItemsSnapshot) {
            const snapshot = parseBundleSnapshot(item.bundleItemsSnapshot);
            if (snapshot && snapshot.length > 0) {
              for (const comp of snapshot) {
                const compQty = item.quantity * comp.quantity;

                if (isCancelling) {
                  await tx.productVariant.updateMany({
                    where: { id: comp.variantId },
                    data: { stock: { increment: compQty } },
                  });
                } else {
                  const reserved = await tx.productVariant.updateMany({
                    where: { id: comp.variantId, stock: { gte: compQty } },
                    data: { stock: { decrement: compQty } },
                  });
                  if (reserved.count !== 1) {
                    throw new OrderConflictError(
                      `Can't reopen this order: not enough stock left for bundle component "${comp.name}".`,
                      409
                    );
                  }
                }

                const variant = await tx.productVariant.findUnique({
                  where: { id: comp.variantId },
                  select: { productId: true },
                });
                if (variant?.productId) {
                  productIds.add(variant.productId);
                  await recordStockEvent(tx, {
                    productId: variant.productId,
                    variantId: comp.variantId,
                    delta: isCancelling ? compQty : -compQty,
                    reason: isCancelling ? "ORDER_CANCEL" : "ORDER_REOPEN",
                    orderId: params.id,
                    actorEmail: adminUser.email || null,
                  });
                }
              }
              continue;
            }
          }

          // Standard items
          if (!item.variantId) continue;

          if (isCancelling) {
            await tx.productVariant.updateMany({
              where: { id: item.variantId },
              data: { stock: { increment: item.quantity } },
            });
            await recordStockEvent(tx, {
              productId: item.productId,
              variantId: item.variantId,
              delta: item.quantity,
              reason: "ORDER_CANCEL",
              orderId: params.id,
              actorEmail: adminUser.email || null,
            });
          } else {
            const reserved = await tx.productVariant.updateMany({
              where: { id: item.variantId, stock: { gte: item.quantity } },
              data: { stock: { decrement: item.quantity } },
            });
            if (reserved.count !== 1) {
              const label = item.size ? `${item.name} (${item.size})` : item.name;
              throw new OrderConflictError(
                `Can't reopen this order: not enough stock left for ${label}.`,
                409
              );
            }
            await recordStockEvent(tx, {
              productId: item.productId,
              variantId: item.variantId,
              delta: -item.quantity,
              reason: "ORDER_REOPEN",
              orderId: params.id,
              actorEmail: adminUser.email || null,
            });
          }
        }

        for (const productId of productIds) {
          await syncProductStock(tx, productId);
        }
      }

      return tx.order.findUniqueOrThrow({ where: { id: params.id } });
    }, { maxWait: 10000, timeout: 30000 });

    if (!order) {
      return NextResponse.json({ error: "ORDER_NOT_FOUND" }, { status: 404 });
    }

    revalidateStock();
    revalidateAdminBadges();

    const updatedOrder = statusChanged
      ? await dispatchStatusEmailAfterCommit(order, newStatus, adminUser.email)
      : order;

    return NextResponse.json(updatedOrder);
  } catch (error) {
    if (error instanceof OrderConflictError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("Order status update failed:", error);
    return NextResponse.json({ error: "ORDER_UPDATE_FAILED" }, { status: 500 });
  }
}
