/**
 * Single source of truth for the brand.
 *
 * The name shown to customers normally comes from the admin "Settings → Store
 * name" (SiteSettings.storeName). BRAND_NAME is the fallback used whenever that
 * is empty or the database is unreachable, and the name for places that have no
 * access to settings (admin login, server logs, email defaults).
 *
 * This module must stay dependency-free: it is imported by client components.
 */
export const BRAND_NAME = "POTION";

/** Lowercase identifier for machine-facing names (upload folder, storage keys). */
export const BRAND_SLUG = "potion";

export const STORAGE_KEYS = {
  cart: `${BRAND_SLUG}-cart`,
  wishlist: `${BRAND_SLUG}-wishlist`,
} as const;

/** Keys used before the rebrand. Read once and migrated, see lib/legacy-storage.ts. */
export const LEGACY_STORAGE_KEYS = {
  cart: "maison-cart",
  wishlist: "maison-wishlist",
} as const;
