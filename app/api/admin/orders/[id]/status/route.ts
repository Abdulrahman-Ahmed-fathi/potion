import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { revalidateStock } from "@/lib/revalidate";
import { syncProductStock } from "@/lib/inventory";
import { parseBundleSnapshot } from "@/lib/bundle";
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
});

/** Thrown inside the transaction; rolls everything back and maps to an HTTP error. */
class OrderConflictError extends Error {
  constructor(
    message: string,
    public status: 409 | 422
  ) {
    super(message);
  }
}

/**
 * Stock rules (stock is reserved when an order is placed):
 *  - moving INTO "CANCELLED" returns the items to stock — exactly once, because
 *    the status change below is a compare-and-set (a repeated or concurrent
 *    request finds the status already changed and does nothing);
 *  - moving OUT of "CANCELLED" reserves the items again, and is refused if the
 *    stock is no longer there;
 *  - a DELIVERED order cannot be cancelled (the goods are with the customer);
 *  - every other change is stock-neutral.
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await auth();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }
    const parsed = statusSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    }
    const newStatus = parsed.data.status;

    const order = await prisma.$transaction(async (tx) => {
      const existing = await tx.order.findUnique({
        where: { id: params.id },
        include: { items: true },
      });
      if (!existing) return null;

      // Nothing to do (also makes a double-click harmless).
      if (existing.status === newStatus) return existing;

      const wasCancelled = existing.status === "CANCELLED";
      const isCancelling = newStatus === "CANCELLED";

      if (isCancelling && existing.status === "DELIVERED") {
        throw new OrderConflictError(
          "A delivered order can't be cancelled.",
          422
        );
      }

      // Compare-and-set: only one request can win this transition.
      const changed = await tx.order.updateMany({
        where: { id: params.id, status: existing.status },
        data: { status: newStatus },
      });
      if (changed.count !== 1) {
        throw new OrderConflictError(
          "This order was just changed by someone else. Refresh the page and try again.",
          409
        );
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
                if (variant?.productId) productIds.add(variant.productId);
              }
              continue;
            }
          }

          // Standard items: variant already deleted from catalogue: nothing to adjust.
          if (!item.variantId) continue;

          if (isCancelling) {
            // Return the reserved units. updateMany: no error if the variant
            // row disappeared in the meantime.
            await tx.productVariant.updateMany({
              where: { id: item.variantId },
              data: { stock: { increment: item.quantity } },
            });
          } else {
            // Reopening a cancelled order: reserve the units again, but only
            // if they are still available.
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
          }
        }

        for (const productId of productIds) {
          await syncProductStock(tx, productId);
        }
      }

      return tx.order.findUniqueOrThrow({ where: { id: params.id } });
    }, { maxWait: 10000, timeout: 30000 });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }
    // Cancelling / reopening moves stock: the cached storefront must follow.
    revalidateStock();
    return NextResponse.json(order);
  } catch (error) {
    if (error instanceof OrderConflictError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("Order status update failed:", error);
    return NextResponse.json({ error: "Failed to update order" }, { status: 500 });
  }
}
