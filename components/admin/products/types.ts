import type { ProductType } from "@/lib/validations";
import type { BundleOutOfStockComponent } from "@/lib/bundle";

export interface AdminProductBrand {
  id: string;
  name: string;
  isOwn: boolean;
}

export interface AdminProductCategory {
  id: string;
  name: string;
}

export interface AdminProductVariant {
  id: string;
  size: string;
  price: number;
  stock: number;
  isDefault: boolean;
}

export interface AdminProductRow {
  id: string;
  name: string;
  nameAr?: string | null;
  description?: string;
  descriptionAr?: string | null;
  slug: string;
  type: ProductType;
  price: number;
  comparePrice?: number | null;
  stock: number;
  lowStockThreshold: number;
  imageUrl: string;
  isActive: boolean;
  isFeatured: boolean;
  isBestSeller: boolean;
  isNew: boolean;
  startsAt?: string | null;
  endsAt?: string | null;
  brand?: { id: string; name: string; isOwn: boolean } | null;
  category?: { id: string; name: string } | null;
  variants: AdminProductVariant[];
  bundlePricing?: {
    regularTotal: number;
    bundlePrice: number;
    savingsAmount: number;
    savingsPercent: number;
    needsReview: boolean;
  };
  bundleStock?: number;
  outOfStockComponents?: BundleOutOfStockComponent[];
}
