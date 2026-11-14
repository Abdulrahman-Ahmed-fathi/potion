// Cached, server-only data loaders for the storefront.
//
// WHY: the database (Neon, Ohio) is far from the shop's customers and the
// owner (Egypt): every query costs 150–300 ms of network latency, and a page
// needs several (settings, products, categories, variants...). Without a
// cross-request cache every navigation paid that cost again — in `next dev`
// even for "static" pages. Here each result is cached (Next.js data cache) and
// dropped immediately when the owner changes something in the admin
// (see lib/revalidate.ts), with a time-based safety net.
//
// Failure policy: errors are never cached. At runtime they propagate (error
// page / stale page is kept); only during `next build`, when there may be no
// database, an empty fallback is used — outside the cache, so it is not stored.

import { cache } from "react";
import { unstable_cache } from "next/cache";
import type { SiteSettings } from "@prisma/client";
import {
  DEFAULT_SITE_SETTINGS,
  getSiteSettings as loadSiteSettings,
  getFeaturedProducts as loadFeatured,
  getBestSellerProducts as loadBestSellers,
  getProducts as loadProducts,
  getProductBySlug as loadProductBySlug,
  getCategories as loadCategories,
  type ProductWithCategory,
} from "@/lib/products";
import { CACHE_TAGS } from "@/lib/revalidate-tags";

const SAFETY_NET_SECONDS = 300;

function isBuildPhase(): boolean {
  return process.env.NEXT_PHASE === "phase-production-build";
}

async function withBuildFallback<T>(load: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await load();
  } catch (error) {
    if (isBuildPhase()) return fallback;
    throw error;
  }
}

const cachedSettings = unstable_cache(loadSiteSettings, ["site-settings"], {
  tags: [CACHE_TAGS.settings],
  revalidate: SAFETY_NET_SECONDS,
});
const cachedFeatured = unstable_cache(loadFeatured, ["featured-products"], {
  tags: [CACHE_TAGS.catalog],
  revalidate: SAFETY_NET_SECONDS,
});
const cachedBestSellers = unstable_cache(loadBestSellers, ["best-sellers"], {
  tags: [CACHE_TAGS.catalog],
  revalidate: SAFETY_NET_SECONDS,
});
const cachedProducts = unstable_cache(loadProducts, ["products"], {
  tags: [CACHE_TAGS.catalog],
  revalidate: SAFETY_NET_SECONDS,
});
const cachedProductBySlug = unstable_cache(loadProductBySlug, ["product-by-slug"], {
  tags: [CACHE_TAGS.catalog],
  revalidate: SAFETY_NET_SECONDS,
});
const cachedCategories = unstable_cache(loadCategories, ["categories"], {
  tags: [CACHE_TAGS.catalog],
  revalidate: SAFETY_NET_SECONDS,
});

// React `cache` on top: the same request never asks twice.
export const getSiteSettings = cache(() =>
  withBuildFallback(
    () => cachedSettings(),
    DEFAULT_SITE_SETTINGS as unknown as SiteSettings
  )
);

export const getFeaturedProducts = (limit = 6) =>
  withBuildFallback(() => cachedFeatured(limit), [] as ProductWithCategory[]);

export const getBestSellerProducts = (limit = 8) =>
  withBuildFallback(() => cachedBestSellers(limit), [] as ProductWithCategory[]);

export const getProducts = (filters?: Parameters<typeof loadProducts>[0]) =>
  withBuildFallback(() => cachedProducts(filters), [] as ProductWithCategory[]);

export const getProductBySlug = (slug: string) =>
  withBuildFallback(() => cachedProductBySlug(slug), null);

export const getCategories = () =>
  withBuildFallback(
    () => cachedCategories(),
    [] as Awaited<ReturnType<typeof loadCategories>>
  );

import { loadActiveShippingRates, type PublicShippingRate } from "@/lib/shipping";

const cachedShippingRates = unstable_cache(loadActiveShippingRates, ["shipping-rates"], {
  tags: [CACHE_TAGS.shipping],
  revalidate: SAFETY_NET_SECONDS,
});

export const getShippingRates = () =>
  withBuildFallback(() => cachedShippingRates(), [] as PublicShippingRate[]);
