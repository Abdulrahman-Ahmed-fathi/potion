// Pure helpers for bundle pricing, stock, validation, and snapshots.
// Reusable across client components, API routes, and unit tests.
// This module must stay pure (no next/cache or database imports).

export interface BundleComponentInput {
  variantId: string;
  price: number;
  stock: number;
  quantity: number;
  name?: string;
  size?: string;
  product?: {
    id?: string;
    name?: string;
    type?: string;
    brandId?: string | null;
    brand?: {
      id?: string;
      name?: string;
      isOwn?: boolean;
    } | null;
  };
}

export interface BundlePricingLine {
  variantId: string;
  quantity: number;
  regularPrice: number;
  regularTotal: number;
  effectiveUnitPrice: number;
  effectiveLineTotal: number;
  name?: string;
  size?: string;
}

export interface BundlePricingResult {
  regularTotal: number;
  bundlePrice: number;
  savingsAmount: number;
  savingsPercent: number;
  isLowerThanRegular: boolean;
  needsReview: boolean;
  lines: BundlePricingLine[];
}

/**
 * Calculates bundle regular total, savings, and scaled effective per-line prices.
 *
 * Each component's effective total inside the bundle is its regular price scaled by
 * bundlePrice / regularTotal (rounded to 2 decimals, with remainder placed on the last
 * line so line totals sum exactly to bundlePrice).
 */
export function calculateBundlePricing(
  components: Array<{
    variantId?: string;
    price: number;
    quantity: number;
    name?: string;
    size?: string;
  }>,
  bundlePrice: number
): BundlePricingResult {
  const roundedBundlePrice = Math.round(Number(bundlePrice || 0) * 100) / 100;
  
  let regularTotal = 0;
  for (const item of components) {
    const qty = Math.max(1, Number(item.quantity) || 1);
    const price = Math.max(0, Number(item.price) || 0);
    regularTotal += price * qty;
  }
  regularTotal = Math.round(regularTotal * 100) / 100;

  const isLowerThanRegular = roundedBundlePrice > 0 && roundedBundlePrice < regularTotal;
  const needsReview = roundedBundlePrice >= regularTotal && regularTotal > 0;
  const savingsAmount = isLowerThanRegular
    ? Math.round((regularTotal - roundedBundlePrice) * 100) / 100
    : 0;
  const savingsPercent =
    regularTotal > 0 && isLowerThanRegular
      ? Math.round((savingsAmount / regularTotal) * 100)
      : 0;

  const ratio = regularTotal > 0 ? roundedBundlePrice / regularTotal : 1;
  const lines: BundlePricingLine[] = [];
  let allocatedLineTotal = 0;

  for (let i = 0; i < components.length; i++) {
    const item = components[i];
    const qty = Math.max(1, Number(item.quantity) || 1);
    const regPrice = Math.max(0, Number(item.price) || 0);
    const regLineTotal = Math.round(regPrice * qty * 100) / 100;

    let effLineTotal: number;
    if (i === components.length - 1) {
      // Put remainder on the last line so sum(lines) === bundlePrice
      effLineTotal = Math.round((roundedBundlePrice - allocatedLineTotal) * 100) / 100;
    } else {
      effLineTotal = Math.round(regLineTotal * ratio * 100) / 100;
      allocatedLineTotal += effLineTotal;
    }

    const effUnitPrice = qty > 0 ? Math.round((effLineTotal / qty) * 100) / 100 : 0;

    lines.push({
      variantId: item.variantId || "",
      quantity: qty,
      regularPrice: regPrice,
      regularTotal: regLineTotal,
      effectiveUnitPrice: effUnitPrice,
      effectiveLineTotal: effLineTotal,
      name: item.name,
      size: item.size,
    });
  }

  return {
    regularTotal,
    bundlePrice: roundedBundlePrice,
    savingsAmount,
    savingsPercent,
    isLowerThanRegular,
    needsReview,
    lines,
  };
}

/**
 * Available stock of a bundle = minimum over components of floor(componentStock / quantity).
 */
export function calculateBundleStock(
  components: Array<{ stock: number; quantity: number }>
): number {
  if (!components || components.length === 0) return 0;
  let minQty = Number.POSITIVE_INFINITY;
  for (const item of components) {
    const qty = Math.max(1, Number(item.quantity) || 1);
    const stock = Math.max(0, Number(item.stock) || 0);
    const availableBundles = Math.floor(stock / qty);
    if (availableBundles < minQty) {
      minQty = availableBundles;
    }
  }
  return minQty === Number.POSITIVE_INFINITY ? 0 : Math.max(0, minQty);
}

export interface BundleValidationResult {
  valid: boolean;
  error?: string;
  regularTotal?: number;
}

/**
 * Validates business rules for creating or updating a bundle:
 * 1. At least 2 component lines.
 * 2. No component product can be a bundle.
 * 3. All components must belong to the same side: either all POTION own-line or one single partner brand.
 * 4. Bundle price must be > 0 and strictly lower than regularTotal.
 */
export function validateBundleRules(
  components: BundleComponentInput[],
  bundlePrice: number
): BundleValidationResult {
  if (!components || components.length < 2) {
    return {
      valid: false,
      error: "A bundle requires at least 2 distinct component products.",
    };
  }

  const seenVariants = new Set<string>();
  for (const item of components) {
    if (!item.variantId) {
      return { valid: false, error: "Every component must specify a valid product variant." };
    }
    if (seenVariants.has(item.variantId)) {
      return { valid: false, error: "A variant cannot be added twice to the same bundle. Adjust quantity instead." };
    }
    seenVariants.add(item.variantId);

    const qty = Number(item.quantity);
    if (!qty || qty < 1) {
      return { valid: false, error: "Component quantity must be at least 1." };
    }

    if (item.product?.type === "BUNDLE") {
      return { valid: false, error: "A bundle cannot contain another bundle." };
    }
  }

  // Brand-side consistency: all own-brand OR all from the exact same partner brand
  const firstComp = components[0];
  const firstIsOwn = Boolean(firstComp.product?.brand?.isOwn);
  const firstBrandId = firstComp.product?.brandId || null;

  for (let i = 1; i < components.length; i++) {
    const comp = components[i];
    const isOwn = Boolean(comp.product?.brand?.isOwn);
    const brandId = comp.product?.brandId || null;

    if (firstIsOwn !== isOwn) {
      return {
        valid: false,
        error: "A bundle cannot mix POTION own-line products with partner-brand products.",
      };
    }

    if (!firstIsOwn && firstBrandId !== brandId) {
      return {
        valid: false,
        error: "All partner products in a bundle must come from the same brand.",
      };
    }
  }

  const pricing = calculateBundlePricing(components, bundlePrice);
  if (bundlePrice <= 0) {
    return {
      valid: false,
      error: "Bundle price must be greater than 0.",
      regularTotal: pricing.regularTotal,
    };
  }

  if (bundlePrice >= pricing.regularTotal) {
    return {
      valid: false,
      error: `Bundle price (${bundlePrice} EGP) must be strictly lower than regular total (${pricing.regularTotal} EGP).`,
      regularTotal: pricing.regularTotal,
    };
  }

  return {
    valid: true,
    regularTotal: pricing.regularTotal,
  };
}

export interface BundleSnapshotItem {
  variantId: string;
  name: string;
  size: string;
  quantity: number;
  regularPrice: number;
  effectiveUnitPrice: number;
}

export function formatBundleSnapshot(lines: BundleSnapshotItem[]): string {
  return JSON.stringify(lines);
}

export function parseBundleSnapshot(
  snapshot: string | null | undefined
): BundleSnapshotItem[] | null {
  if (!snapshot) return null;
  try {
    const parsed = JSON.parse(snapshot);
    if (Array.isArray(parsed)) return parsed;
    return null;
  } catch {
    return null;
  }
}

/**
 * Checks whether a bundle (or scheduled product) is currently within its optional
 * [startsAt, endsAt] availability window (inclusive).
 */
export function isBundleWithinWindow(
  bundle: {
    startsAt?: Date | string | null;
    endsAt?: Date | string | null;
  },
  now: Date = new Date()
): boolean {
  const nowMs = now.getTime();
  if (bundle.startsAt) {
    const startMs = new Date(bundle.startsAt).getTime();
    if (!Number.isNaN(startMs) && nowMs < startMs) {
      return false;
    }
  }
  if (bundle.endsAt) {
    const endMs = new Date(bundle.endsAt).getTime();
    if (!Number.isNaN(endMs) && nowMs > endMs) {
      return false;
    }
  }
  return true;
}

export interface BundleOutOfStockComponent {
  productName: string;
  variantSize?: string;
  available: number;
  required: number;
  inactive?: boolean;
}

/**
 * Returns the list of bundle components that are inactive or have insufficient stock.
 */
export function getBundleOutOfStockComponents(
  bundleItems: Array<{
    quantity: number;
    variant: {
      size?: string;
      stock: number;
      product: {
        name: string;
        isActive: boolean;
      };
    };
  }>
): BundleOutOfStockComponent[] {
  const out: BundleOutOfStockComponent[] = [];
  for (const item of bundleItems) {
    const required = Math.max(1, item.quantity || 1);
    const available = Math.max(0, item.variant.stock ?? 0);
    const inactive = !item.variant.product.isActive;
    if (inactive || available < required) {
      out.push({
        productName: item.variant.product.name,
        variantSize: item.variant.size,
        available,
        required,
        inactive,
      });
    }
  }
  return out;
}

