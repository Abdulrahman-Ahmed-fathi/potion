import { prisma } from "@/lib/prisma";
import { BRAND_NAME } from "@/lib/brand";
import type { Brand, Product, ProductType, ProductVariant, SiteSettings } from "@prisma/client";
import {
  calculateBundlePricing,
  calculateBundleStock,
  getBundleOutOfStockComponents,
  isBundleWithinWindow,
  type BundleOutOfStockComponent,
  type BundlePricingResult,
} from "@/lib/bundle";

export function activeBundleWindowWhere(now: Date = new Date()) {
  return {
    OR: [
      { type: { not: "BUNDLE" as const } },
      {
        AND: [
          { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
          { OR: [{ endsAt: null }, { endsAt: { gte: now } }] },
        ],
      },
    ],
  };
}

export type ProductWithCategory = Product & {
  category: { id: string; name: string; slug: string } | null;
  brand: { id: string; name: string; slug: string; isOwn: boolean; logoUrl: string | null } | null;
  variants: ProductVariant[];
  bundleItems?: Array<{
    id: string;
    quantity: number;
    sortOrder: number;
    variant: ProductVariant & {
      product: Product & {
        brand: { id: string; name: string; slug: string; isOwn: boolean } | null;
      };
    };
  }>;
  bundlePricing?: BundlePricingResult;
  bundleStock?: number;
  outOfStockComponents?: BundleOutOfStockComponent[];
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
  logoUrl: "/potion-logo.png",
  logoLightUrl: "/potion-logo-light.png",
  logoWidth: 1024,
  logoHeight: 372,
  faviconUrl: null,
  heroPrimaryCtaText: "Shop Products",
  heroPrimaryCtaLink: "/products",
  heroSecondaryCtaText: "View Bundles",
  heroSecondaryCtaLink: "/bundles",
  trustStripItems: "[]",
  homepageSections: "[]",
  featuredBundleIds: "[]",
  featuredCategoryIds: "[]",
  featuredBrandIds: "[]",
  brandStoryTitle: `The ${BRAND_NAME} Story`,
  brandStoryText: "",
  updatedAt: new Date(),
  aboutGalleryImages: "[]",
  aboutHeroImageUrl: "",
  showAboutGallerySection: true,
  mapLocations: "[]",
  showMapSection: true,
  showWhatsAppButton: true,
};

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

export const baseProductInclude = {
  category: { select: { id: true, name: true, slug: true } },
  brand: { select: { id: true, name: true, slug: true, isOwn: true, logoUrl: true } },
  variants: { orderBy: { sortOrder: "asc" as const } },
};

export const bundleItemsInclude = {
  orderBy: { sortOrder: "asc" as const },
  include: {
    variant: {
      include: {
        product: {
          include: {
            brand: { select: { id: true, name: true, slug: true, isOwn: true } },
          },
        },
      },
    },
  },
};

export const productInclude = {
  ...baseProductInclude,
  bundleItems: bundleItemsInclude,
};

/**
 * Loads bundle components for any products in the list that are of type BUNDLE
 * and do not already have bundleItems loaded, then enriches them with bundlePricing & stock.
 * For regular products (PERFUME, SKINCARE, etc.), no bundle queries are executed.
 */
export async function enrichProductsWithBundles<T extends {
  id: string;
  type: ProductType;
  price: number;
  variants: ProductVariant[];
  bundleItems?: Array<{
    id: string;
    quantity: number;
    sortOrder: number;
    variant: ProductVariant & {
      product: Product & {
        brand: { id: string; name: string; slug: string; isOwn: boolean } | null;
      };
    };
  }>;
}>(products: T[]): Promise<ProductWithCategory[]> {
  const bundleProductsToFetch = products.filter(
    (p) => p.type === "BUNDLE" && (!p.bundleItems || p.bundleItems.length === 0)
  );

  if (bundleProductsToFetch.length > 0) {
    const bundleIds = bundleProductsToFetch.map((p) => p.id);
    const bundleItems = await prisma.bundleItem.findMany({
      where: { bundleId: { in: bundleIds } },
      orderBy: { sortOrder: "asc" },
      include: {
        variant: {
          include: {
            product: {
              include: {
                brand: { select: { id: true, name: true, slug: true, isOwn: true } },
              },
            },
          },
        },
      },
    });

    const itemsByBundleId = new Map<string, typeof bundleItems>();
    for (const item of bundleItems) {
      const list = itemsByBundleId.get(item.bundleId) || [];
      list.push(item);
      itemsByBundleId.set(item.bundleId, list);
    }

    for (const p of bundleProductsToFetch) {
      p.bundleItems = itemsByBundleId.get(p.id) || [];
    }
  }

  return products.map(enrichProductWithBundleData) as unknown as ProductWithCategory[];
}

/**
 * Decorates a product with computed bundle pricing and stock if it is a BUNDLE.
 */
export function enrichProductWithBundleData<T extends {
  type: ProductType;
  price: number;
  variants: ProductVariant[];
  bundleItems?: Array<{
    id: string;
    quantity: number;
    sortOrder: number;
    variant: ProductVariant & {
      product: Product & {
        brand: { id: string; name: string; slug: string; isOwn: boolean } | null;
      };
    };
  }>;
}>(product: T): T & {
  bundlePricing?: BundlePricingResult;
  bundleStock?: number;
  outOfStockComponents?: BundleOutOfStockComponent[];
} {
  if (product.type !== "BUNDLE" || !product.bundleItems || product.bundleItems.length === 0) {
    return product;
  }

  const defaultVariant = getDefaultVariant(product);
  const bundlePrice = defaultVariant ? defaultVariant.price : product.price;

  const componentsForPricing = product.bundleItems.map((bi) => ({
    variantId: bi.variant.id,
    price: bi.variant.price,
    quantity: bi.quantity,
    name: bi.variant.product.name,
    size: bi.variant.size,
  }));

  const pricing = calculateBundlePricing(componentsForPricing, bundlePrice);

  const componentsForStock = product.bundleItems.map((bi) => ({
    stock: bi.variant.stock,
    quantity: bi.quantity,
  }));

  const stock = calculateBundleStock(componentsForStock);
  const outOfStockComponents = getBundleOutOfStockComponents(product.bundleItems);

  return {
    ...product,
    bundlePricing: pricing,
    bundleStock: stock,
    outOfStockComponents,
  };
}

export async function getFeaturedProducts(limit = 6) {
  try {
    const products = await prisma.product.findMany({
      where: { isActive: true, isFeatured: true, AND: [activeBundleWindowWhere()] },
      include: baseProductInclude,
      take: limit,
      orderBy: { createdAt: "desc" },
    });
    return await enrichProductsWithBundles(products);
  } catch (error) {
    return handleDbError("featured products", error, [] as ProductWithCategory[]);
  }
}

export async function getBestSellerProducts(limit = 8) {
  try {
    const products = await prisma.product.findMany({
      where: { isActive: true, isBestSeller: true, AND: [activeBundleWindowWhere()] },
      include: baseProductInclude,
      take: limit,
      orderBy: { createdAt: "desc" },
    });
    return await enrichProductsWithBundles(products);
  } catch (error) {
    return handleDbError("best seller products", error, [] as ProductWithCategory[]);
  }
}

export async function getPotionProducts(limit = 8) {
  try {
    const products = await prisma.product.findMany({
      where: {
        isActive: true,
        brand: { isOwn: true },
        type: { not: "BUNDLE" },
      },
      include: baseProductInclude,
      take: limit,
      orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
    });
    return products.map(enrichProductWithBundleData);
  } catch (error) {
    return handleDbError("POTION products", error, [] as ProductWithCategory[]);
  }
}

export async function getBundles(limit = 12) {
  try {
    const bundles = await prisma.product.findMany({
      where: {
        isActive: true,
        type: "BUNDLE",
        AND: [activeBundleWindowWhere()],
      },
      include: productInclude,
      take: limit,
      orderBy: { createdAt: "desc" },
    });
    return bundles.map(enrichProductWithBundleData);
  } catch (error) {
    return handleDbError("bundles", error, [] as ProductWithCategory[]);
  }
}

export async function getBrands(options?: { activeOnly?: boolean }) {
  try {
    const where = options?.activeOnly !== false ? { isActive: true } : {};
    return await prisma.brand.findMany({
      where,
      include: {
        _count: {
          select: { products: { where: { isActive: true } } },
        },
      },
      orderBy: [{ isOwn: "desc" }, { sortOrder: "asc" }, { name: "asc" }],
    });
  } catch (error) {
    return handleDbError("brands", error, [] as Array<Brand & { _count: { products: number } }>);
  }
}

export async function getPartnerBrands(limit?: number) {
  try {
    const brands = await getBrands({ activeOnly: true });
    const partners = brands.filter((b) => !b.isOwn);
    return limit ? partners.slice(0, limit) : partners;
  } catch (error) {
    return handleDbError("partner brands", error, [] as Array<Brand & { _count: { products: number } }>);
  }
}

function decodeSlug(slug: string): string {
  try {
    return decodeURIComponent(slug);
  } catch {
    return slug;
  }
}

export async function getBrandBySlug(rawSlug: string) {
  const slug = decodeSlug(rawSlug);
  try {
    const brand = await prisma.brand.findUnique({
      where: { slug },
      include: {
        products: {
          where: { isActive: true, AND: [activeBundleWindowWhere()] },
          include: baseProductInclude,
          orderBy: { createdAt: "desc" },
        },
        _count: {
          select: { products: { where: { isActive: true, AND: [activeBundleWindowWhere()] } } },
        },
      },
    });
    if (!brand) return null;
    const enrichedProducts = await enrichProductsWithBundles(brand.products);
    return {
      ...brand,
      products: enrichedProducts,
    };
  } catch (error) {
    return handleDbError(`brand "${slug}"`, error, null);
  }
}

export async function getProducts(filters?: {
  ids?: string[];
  type?: ProductType | ProductType[] | string | string[];
  brand?: string | string[];
  category?: string | string[];
  gender?: string;
  search?: string;
  sort?: string;
  minPrice?: number;
  maxPrice?: number;
  isOwnBrand?: boolean;
  inStockOnly?: boolean;
  take?: number;
}) {
  const where: Record<string, unknown> = { isActive: true, AND: [activeBundleWindowWhere()] };

  if (filters?.ids && filters.ids.length > 0) {
    where.id = { in: filters.ids };
  }

  if (filters?.type) {
    if (Array.isArray(filters.type)) {
      where.type = { in: filters.type };
    } else if (typeof filters.type === "string" && filters.type.includes(",")) {
      where.type = { in: filters.type.split(",") };
    } else {
      where.type = filters.type;
    }
  }

  if (filters?.brand) {
    if (Array.isArray(filters.brand)) {
      where.brand = { slug: { in: filters.brand } };
    } else if (filters.brand.includes(",")) {
      where.brand = { slug: { in: filters.brand.split(",") } };
    } else {
      where.brand = { slug: filters.brand };
    }
  }

  if (filters?.isOwnBrand !== undefined) {
    where.brand = { ...(where.brand as object || {}), isOwn: filters.isOwnBrand };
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
      { brand: { name: { contains: filters.search, mode: "insensitive" } } },
    ];
  }

  if (filters?.minPrice !== undefined || filters?.maxPrice !== undefined) {
    where.price = {};
    if (filters.minPrice !== undefined)
      (where.price as Record<string, number>).gte = filters.minPrice;
    if (filters.maxPrice !== undefined)
      (where.price as Record<string, number>).lte = filters.maxPrice;
  }

  let orderBy: Record<string, string> | Array<Record<string, string>> = { createdAt: "desc" };
  if (filters?.sort === "price-asc") orderBy = { price: "asc" };
  if (filters?.sort === "price-desc") orderBy = { price: "desc" };
  if (filters?.sort === "newest") orderBy = { createdAt: "desc" };
  if (filters?.sort === "best-sellers") orderBy = [{ isBestSeller: "desc" }, { createdAt: "desc" }];

  try {
    const products = await prisma.product.findMany({
      where,
      include: baseProductInclude,
      orderBy,
      ...(filters?.take ? { take: filters.take } : {}),
    });

    const enriched = await enrichProductsWithBundles(products);
    if (filters?.inStockOnly) {
      return enriched.filter((p) => {
        if (p.type === "BUNDLE") return (p.bundleStock || 0) > 0;
        return p.variants.some((v) => v.stock > 0);
      });
    }

    return enriched;
  } catch (error) {
    return handleDbError("products", error, [] as ProductWithCategory[]);
  }
}

export async function getProductBySlug(rawSlug: string) {
  const slug = decodeSlug(rawSlug);
  try {
    const product = await prisma.product.findUnique({
      where: { slug },
      include: baseProductInclude,
    });
    if (!product) return null;
    if (product.type === "BUNDLE" && !isBundleWithinWindow(product)) {
      return null;
    }
    const [enriched] = await enrichProductsWithBundles([product]);
    return enriched || null;
  } catch (error) {
    return handleDbError(`product "${slug}"`, error, null);
  }
}

/**
 * Finds bundles that contain a given product (for "Also available in bundles" block).
 */
export async function getBundlesContainingProduct(productId: string) {
  try {
    const bundles = await prisma.product.findMany({
      where: {
        isActive: true,
        type: "BUNDLE",
        AND: [activeBundleWindowWhere()],
        bundleItems: {
          some: {
            variant: {
              productId,
            },
          },
        },
      },
      include: productInclude,
      take: 4,
    });
    return bundles.map(enrichProductWithBundleData);
  } catch (error) {
    return handleDbError(`bundles containing product "${productId}"`, error, []);
  }
}

export async function getCategories() {
  try {
    return await prisma.category.findMany({
      include: { _count: { select: { products: { where: { isActive: true } } } } },
      orderBy: { name: "asc" },
    });
  } catch (error) {
    return handleDbError("categories", error, []);
  }
}
