import type { Prisma } from "@prisma/client";

/**
 * `Product.stock` is a denormalised total of its variants' stock. Recompute it
 * from the variants (the source of truth) rather than incrementing/decrementing
 * it in parallel, so it can never drift or go negative because of a stale value.
 *
 * Must be called inside the same transaction that changed the variants.
 */
export async function syncProductStock(
  tx: Prisma.TransactionClient,
  productId: string
): Promise<void> {
  const total = await tx.productVariant.aggregate({
    where: { productId },
    _sum: { stock: true },
  });
  await tx.product.update({
    where: { id: productId },
    data: { stock: total._sum.stock ?? 0 },
  });
}
