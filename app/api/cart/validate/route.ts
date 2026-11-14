import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getVariantDisplayPrice } from "@/lib/products";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const bodySchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        variantId: z.string().min(1),
        quantity: z.number().int().min(1).max(100),
      })
    )
    .max(50),
});

export type CartValidationReason =
  | "product_unavailable"
  | "size_unavailable"
  | "out_of_stock";

export interface CartValidationResult {
  productId: string;
  variantId: string;
  available: boolean;
  reason?: CartValidationReason;
  /** Current catalogue data (only when the product and size still exist). */
  name?: string;
  slug?: string;
  imageUrl?: string;
  size?: string;
  price?: number;
  stock?: number;
}

/**
 * Checks cart lines (kept in the customer's localStorage, so possibly days old)
 * against the live catalogue: product still active, size still exists, stock,
 * and current price. Read-only; the order API re-checks everything on submit.
 */
export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  if (ip && !checkRateLimit(`cart-validate:${ip}`, 120, 10 * 60 * 1000)) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid cart data" }, { status: 400 });
  }

  try {
    const productIds = [...new Set(parsed.data.items.map((i) => i.productId))];
    const products = await prisma.product.findMany({
      where: { id: { in: productIds }, isActive: true },
      include: { variants: true },
    });

    const results: CartValidationResult[] = parsed.data.items.map((item) => {
      const base = { productId: item.productId, variantId: item.variantId };
      const product = products.find((p) => p.id === item.productId);
      if (!product) {
        return { ...base, available: false, reason: "product_unavailable" as const };
      }
      const variant = product.variants.find((v) => v.id === item.variantId);
      if (!variant) {
        return {
          ...base,
          available: false,
          reason: "size_unavailable" as const,
          name: product.name,
        };
      }
      const info = {
        name: product.name,
        slug: product.slug,
        imageUrl: product.imageUrl,
        size: variant.size,
        price: getVariantDisplayPrice(product, variant).price,
        stock: variant.stock,
      };
      if (variant.stock <= 0) {
        return { ...base, ...info, available: false, reason: "out_of_stock" as const };
      }
      return { ...base, ...info, available: true };
    });

    return NextResponse.json({ results });
  } catch (error) {
    console.error("Cart validation failed:", error);
    return NextResponse.json({ error: "Validation failed" }, { status: 500 });
  }
}
