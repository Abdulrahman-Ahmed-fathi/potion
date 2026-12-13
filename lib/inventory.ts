import type { Prisma } from "@prisma/client";
import { calculateBundleStock } from "@/lib/bundle";

export type StockEventReason =
  | "MANUAL_EDIT"
  | "ORDER_RESERVE"
  | "ORDER_CANCEL"
  | "ORDER_REOPEN"
  | "CSV_IMPORT";

/**
 * Records a StockEvent row inside the same Prisma transaction as the stock mutation.
 * Skips zero-delta writes.
 */
export async function recordStockEvent(
  tx: Prisma.TransactionClient,
  input: {
    productId: string;
    variantId?: string | null;
    delta: number;
    reason: StockEventReason;
    orderId?: string | null;
    actorEmail?: string | null;
  }
): Promise<void> {
  if (!input.delta) return;
  await tx.stockEvent.create({
    data: {
      productId: input.productId,
      variantId: input.variantId ?? null,
      delta: input.delta,
      reason: input.reason,
      orderId: input.orderId ?? null,
      actorEmail: input.actorEmail ?? null,
    },
  });
}

/**
 * `Product.stock` is a denormalised total of its variants' stock (or derived bottleneck
 * quantity for bundles). Recompute it from the source of truth rather than
 * incrementing/decrementing it in parallel, so it can never drift or go negative.
 *
 * Must be called inside the same transaction that changed the variants.
 */
export async function syncProductStock(
  tx: Prisma.TransactionClient,
  productId: string
): Promise<void> {
  const product = await tx.product.findUnique({
    where: { id: productId },
    select: { id: true, type: true },
  });
  if (!product) return;

  if (product.type === "BUNDLE") {
    const items = await tx.bundleItem.findMany({
      where: { bundleId: productId },
      include: { variant: { select: { stock: true } } },
    });
    const derivedStock = calculateBundleStock(
      items.map((i) => ({
        stock: i.variant?.stock ?? 0,
        quantity: i.quantity,
      }))
    );
    await tx.product.update({
      where: { id: productId },
      data: { stock: derivedStock },
    });
    await tx.productVariant.updateMany({
      where: { productId },
      data: { stock: derivedStock },
    });
    return;
  }

  // Standard product: sum of its variants
  const total = await tx.productVariant.aggregate({
    where: { productId },
    _sum: { stock: true },
  });
  await tx.product.update({
    where: { id: productId },
    data: { stock: total._sum.stock ?? 0 },
  });

  // Also sync any bundles containing this product's variants
  const containingBundles = await tx.bundleItem.findMany({
    where: { variant: { productId } },
    select: { bundleId: true },
  });

  const uniqueBundleIds = [...new Set(containingBundles.map((b) => b.bundleId))];
  for (const bId of uniqueBundleIds) {
    const bItems = await tx.bundleItem.findMany({
      where: { bundleId: bId },
      include: { variant: { select: { stock: true } } },
    });
    const bundleStock = calculateBundleStock(
      bItems.map((i) => ({
        stock: i.variant?.stock ?? 0,
        quantity: i.quantity,
      }))
    );
    await tx.product.update({
      where: { id: bId },
      data: { stock: bundleStock },
    });
    await tx.productVariant.updateMany({
      where: { productId: bId },
      data: { stock: bundleStock },
    });
  }
}
