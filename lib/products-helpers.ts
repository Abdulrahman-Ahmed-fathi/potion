import type { PrismaClient } from "@prisma/client";
import { slugOrFallback } from "@/lib/utils";

/**
 * Given a desired slug that already exists, generates a free alternative
 * (e.g. "oud-royal-2", "oud-royal-3", ...).
 */
export async function suggestAvailableSlug(
  prisma: Pick<PrismaClient, "product">,
  desiredSlug: string,
  excludeProductId?: string
): Promise<string> {
  const base = slugOrFallback(desiredSlug, "product");
  const existing = await prisma.product.findMany({
    where: {
      slug: { startsWith: base },
      ...(excludeProductId ? { id: { not: excludeProductId } } : {}),
    },
    select: { slug: true },
  });
  const taken = new Set(existing.map((p) => p.slug));
  if (!taken.has(base)) return base;

  let counter = 2;
  while (taken.has(`${base}-${counter}`)) {
    counter += 1;
  }
  return `${base}-${counter}`;
}

export interface LowStockProductItem {
  id: string;
  name: string;
  slug: string;
  stock: number;
  lowStockThreshold: number;
  isActive: boolean;
  lowVariants: Array<{ id: string; size: string; stock: number }>;
}

/**
 * Filters active (published) products where any size variant is at or under
 * `lowStockThreshold` (or total stock <= threshold when no variants exist).
 * Excludes bundles (bundle stock is derived from component variants).
 */
export function filterLowStockProducts(
  products: Array<{
    id: string;
    name: string;
    slug: string;
    type: string;
    stock: number;
    lowStockThreshold: number;
    isActive: boolean;
    variants: Array<{ id: string; size: string; stock: number }>;
  }>
): LowStockProductItem[] {
  const result: LowStockProductItem[] = [];
  for (const p of products) {
    if (!p.isActive) continue;
    if (p.type === "BUNDLE") continue;
    const threshold = Number.isFinite(p.lowStockThreshold) ? p.lowStockThreshold : 3;
    const lowVariants = p.variants.filter((v) => v.stock <= threshold);
    const hasLowStock =
      p.variants.length > 0 ? lowVariants.length > 0 : p.stock <= threshold;
    if (hasLowStock) {
      result.push({
        id: p.id,
        name: p.name,
        slug: p.slug,
        stock: p.stock,
        lowStockThreshold: threshold,
        isActive: p.isActive,
        lowVariants,
      });
    }
  }
  return result.sort((a, b) => a.stock - b.stock);
}
