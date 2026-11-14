import { prisma } from "@/lib/prisma";
import { BRAND_NAME } from "@/lib/brand";
import type { Product, ProductVariant, SiteSettings } from "@prisma/client";

export type ProductWithCategory = Product & {
  category: { id: string; name: string; slug: string } | null;
  variants: ProductVariant[];
};

export function getDefaultVariant<T extends { isDefault: boolean }>(
  product: { variants: T[] }
): T | null {
  return product.variants.find((v) => v.isDefault) || product.variants[0] || null;
}

/**
 * Variant to preselect: the default size, unless it is sold out and another
 * size is still available (otherwise "Add to cart" would fail on first click
 * although the product can be bought).
 */
export function getInitialVariant<T extends { isDefault: boolean; stock: number }>(
  product: { variants: T[] }
): T | null {
  const preferred = getDefaultVariant(product);
  if (preferred && preferred.stock > 0) return preferred;
  return product.variants.find((v) => v.stock > 0) || preferred;
}

export function getVariantDisplayPrice(
  product: { comparePrice?: number | null },
  variant: { price: number }
): { price: number; comparePrice: number | null; hasSale: boolean } {
  const comparePrice =
    product.comparePrice != null && product.comparePrice > variant.price
      ? product.comparePrice
      : null;
  return {
    price: variant.price,
    comparePrice,
    hasSale: !!comparePrice && comparePrice > variant.price,
  };
}

export function getProductDisplayPrice(product: {
  price: number;
  comparePrice?: number | null;
  variants?: { price: number; isDefault: boolean }[];
}): {
  price: number;
  comparePrice: number | null;
  hasSale: boolean;
} {
  const defaultVariant =
    product.variants?.find((v) => v.isDefault) || product.variants?.[0];
  const basePrice = defaultVariant ? defaultVariant.price : product.price;
  const comparePrice =
    product.comparePrice != null && product.comparePrice > basePrice
      ? product.comparePrice
      : null;
  return {
    price: basePrice,
    comparePrice,
    hasSale: !!comparePrice && comparePrice > basePrice,
  };
}

export const DEFAULT_SITE_SETTINGS = {
  id: "singleton",
  storeName: BRAND_NAME,
  tagline: "",
  phone: "",
  email: "",
  address: "",
  instagram: "",
  facebook: "",
  whatsapp: "",
  aboutText: "",
  heroTitle: `Welcome to ${BRAND_NAME}`,
  heroSubtitle: "",
  heroImageUrl: "",
  logoUrl: "",
  updatedAt: new Date(),
  aboutGalleryImages: "[]",
  aboutHeroImageUrl: "",
  showAboutGallerySection: true,
  mapLocations: "[]",
  showMapSection: true,
  showWhatsAppButton: true,
};

/**
 * Data-access failure policy.
 *
 * A database error is always RETHROWN (never turned into `[]` / `null`): an
 * empty result would look like "no products" / "product not found" and get
 * cached and served to every visitor. A thrown error keeps the previous good
 * page / cache entry and shows the error page on a cold request.
 *
 * The build-time exception (no database during `next build`) lives in
 * lib/data.ts, outside the cache, so a fallback is never cached.
 *
 * These are the raw, UNCACHED loaders — server code should use lib/data.ts.
 */
function handleDbError<T>(what: string, error: unknown, fallback: T): T {
  void fallback;
  console.error(`Error fetching ${what}:`, error);
  throw error;
}

export async function getSiteSettings() {
  try {
    const settings = await prisma.siteSettings.findUnique({
      where: { id: "singleton" },
    });
    if (settings) return settings;
    // First run: several requests can get here at once; upsert is atomic.
    return await prisma.siteSettings.upsert({
      where: { id: "singleton" },
      update: {},
      create: { id: "singleton" },
    });
  } catch (error) {
    return handleDbError(
      "site settings",
      error,
      DEFAULT_SITE_SETTINGS as unknown as SiteSettings
    );
  }
}

const variantInclude = { orderBy: { sortOrder: "asc" as const } };

export async function getFeaturedProducts(limit = 6) {
  try {
    const products = await prisma.product.findMany({
      where: { isActive: true, isFeatured: true },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        variants: variantInclude,
      },
      take: limit,
      orderBy: { createdAt: "desc" },
    });
    return products;
  } catch (error) {
    return handleDbError("featured products", error, [] as ProductWithCategory[]);
  }
}

export async function getBestSellerProducts(limit = 8) {
  try {
    const products = await prisma.product.findMany({
      where: { isActive: true, isBestSeller: true },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        variants: variantInclude,
      },
      take: limit,
      orderBy: { createdAt: "desc" },
    });
    return products;
  } catch (error) {
    return handleDbError("best seller products", error, [] as ProductWithCategory[]);
  }
}

export async function getProducts(filters?: {
  ids?: string[];
  category?: string | string[];
  gender?: string;
  search?: string;
  sort?: string;
  minPrice?: number;
  maxPrice?: number;
}) {
  const where: Record<string, unknown> = { isActive: true };

  if (filters?.ids && filters.ids.length > 0) {
    where.id = { in: filters.ids };
  }
  if (filters?.category) {
    if (Array.isArray(filters.category)) {
      where.category = { slug: { in: filters.category } };
    } else if (filters.category.includes(",")) {
      where.category = { slug: { in: filters.category.split(",") } };
    } else {
      where.category = { slug: filters.category };
    }
  }
  if (filters?.gender && filters.gender !== "All") {
    where.gender = filters.gender;
  }
  if (filters?.search) {
    where.OR = [
      { name: { contains: filters.search, mode: "insensitive" } },
      { description: { contains: filters.search, mode: "insensitive" } },
    ];
  }
  if (filters?.minPrice !== undefined || filters?.maxPrice !== undefined) {
    where.price = {};
    if (filters.minPrice !== undefined)
      (where.price as Record<string, number>).gte = filters.minPrice;
    if (filters.maxPrice !== undefined)
      (where.price as Record<string, number>).lte = filters.maxPrice;
  }

  let orderBy: Record<string, string> = { createdAt: "desc" };
  if (filters?.sort === "price-asc") orderBy = { price: "asc" };
  if (filters?.sort === "price-desc") orderBy = { price: "desc" };
  if (filters?.sort === "newest") orderBy = { createdAt: "desc" };

  try {
    const products = await prisma.product.findMany({
      where,
      include: {
        category: { select: { id: true, name: true, slug: true } },
        variants: variantInclude,
      },
      orderBy,
    });
    return products;
  } catch (error) {
    return handleDbError("products", error, [] as ProductWithCategory[]);
  }
}

/** Route params arrive percent-encoded for non-ASCII slugs (e.g. Arabic). */
function decodeSlug(slug: string): string {
  try {
    return decodeURIComponent(slug);
  } catch {
    return slug;
  }
}

export async function getProductBySlug(rawSlug: string) {
  const slug = decodeSlug(rawSlug);
  try {
    const product = await prisma.product.findUnique({
      where: { slug },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        variants: variantInclude,
      },
    });
    if (!product) return null;
    return product;
  } catch (error) {
    return handleDbError(`product "${slug}"`, error, null);
  }
}

export async function getCategories() {
  try {
    return await prisma.category.findMany({
      include: { _count: { select: { products: true } } },
      orderBy: { name: "asc" },
    });
  } catch (error) {
    return handleDbError("categories", error, []);
  }
}
