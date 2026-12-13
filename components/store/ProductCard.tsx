"use client";

import { useState } from "react";
import { Link } from "@/i18n/routing";
import { SafeImage } from "@/components/store/SafeImage";
import toast from "react-hot-toast";
import { Crown, Sparkles, ShoppingBag } from "lucide-react";
import { useLocale } from "next-intl";
import { useCartStore } from "@/lib/cart";
import { localized } from "@/lib/i18n-content";
import { storeCopy } from "@/lib/store-copy";
import { formatPrice, parseFragranceNotes } from "@/lib/utils";
import {
  getDefaultVariant,
  getInitialVariant,
  getProductDisplayPrice,
  getVariantDisplayPrice,
} from "@/lib/product-display";
import type { ProductWithCategory } from "@/lib/products";
import { Badge } from "@/components/ui/badge";
import { WishlistButton } from "@/components/store/WishlistButton";
import { ProductSizeSelector } from "@/components/store/ProductSizeSelector";
import { QuickShopModal } from "@/components/store/QuickShopModal";
import { AddedToBagModal } from "@/components/store/AddedToBagModal";

interface ProductCardProps {
  product: ProductWithCategory;
  index?: number;
  priority?: boolean;
}

export function ProductCard({ product, priority = false }: ProductCardProps) {
  const locale = useLocale();
  const t = (key: Parameters<typeof storeCopy>[1]) => storeCopy(locale, key);
  const addItem = useCartStore((s) => s.addItem);
  const displayName = localized(product, "name", locale);
  const displayAlt = localized(product, "imageAlt", locale) || displayName;
  const displayBrand = localized(product.brand, "name", locale);
  const displayCategory = localized(product.category, "name", locale);

  const defaultVariant = getDefaultVariant(product);
  const [selectedVariantId, setSelectedVariantId] = useState(getInitialVariant(product)?.id || "");
  const [quickShopOpen, setQuickShopOpen] = useState(false);
  const [addedOpen, setAddedOpen] = useState(false);
  const [lastAddedVariantId, setLastAddedVariantId] = useState<string | null>(null);

  if (!defaultVariant) return null;

  const pricing = getProductDisplayPrice(product);
  const notes = parseFragranceNotes(product.notes);
  const topNote = notes.top[0];
  const hasMultipleSizes = product.variants.length > 1;
  const isBundle = product.type === "BUNDLE";
  const totalStock = product.variants.reduce((acc, v) => acc + v.stock, 0);
  const bundleStock = isBundle ? product.bundleStock ?? totalStock : totalStock;
  const outOfStock = bundleStock <= 0;

  const addVariantToCart = (variantId: string) => {
    const variant = product.variants.find((v) => v.id === variantId);
    if (!variant) return;
    if ((isBundle ? bundleStock : variant.stock) <= 0) {
      toast.error(t("outOfStock"));
      return;
    }
    const variantPricing = getVariantDisplayPrice(product, variant);

    let bundlePayload = {};
    if (isBundle && product.bundlePricing) {
      bundlePayload = {
        isBundle: true,
        regularTotal: product.bundlePricing.regularTotal,
        savingsAmount: product.bundlePricing.savingsAmount,
        savingsPercent: product.bundlePricing.savingsPercent,
        components: product.bundleItems?.map((bi, idx) => ({
          productName: bi.variant.product.name,
          productNameAr: bi.variant.product.nameAr ?? null,
          variantSize: bi.variant.size,
          quantity: bi.quantity,
          regularPrice: bi.variant.price,
          effectivePrice: product.bundlePricing?.lines[idx]?.effectiveUnitPrice ?? bi.variant.price,
        })),
      };
    }

    addItem({
      productId: product.id,
      variantId: variant.id,
      size: variant.size,
      name: product.name,
      nameAr: product.nameAr ?? null,
      price: variantPricing.price,
      imageUrl: product.imageUrl,
      slug: product.slug,
      stock: isBundle ? bundleStock : variant.stock,
      ...bundlePayload,
    });
    toast.success(locale === "ar" ? "أُضيف المنتج إلى السلة" : "Added to cart");
    setLastAddedVariantId(variant.id);
    setQuickShopOpen(false);
    setAddedOpen(true);
  };

  const handleDesktopAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    addVariantToCart(selectedVariantId);
  };

  const handleMobileIconClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (outOfStock) {
      toast.error(t("outOfStock"));
      return;
    }
    setQuickShopOpen(true);
  };

  return (
    <>
      <article className="group relative flex h-full flex-col">
        <Link href={`/products/${product.slug}`} className="flex h-full flex-col">
          <div className="relative aspect-[3/4] overflow-hidden rounded-xl bg-blush shadow-sm transition-shadow duration-300 group-hover:shadow-luxury-sm">
            <SafeImage
              src={product.imageUrl}
              alt={displayAlt}
              fill
              className="object-cover transition-transform duration-700 group-hover:scale-105"
              sizes="(max-width: 768px) 50vw, 25vw"
              priority={priority}
              fetchPriority={priority ? "high" : undefined}
            />

            <div className="absolute start-2.5 top-2.5 flex flex-col items-start gap-1.5 sm:start-3 sm:top-3">
              {isBundle ? (
                <Badge className="bg-primary/15 text-primary font-bold tracking-wider shadow-sm flex items-center gap-1">
                  <Sparkles className="h-3 w-3" /> {locale === "ar" ? "باقة" : "Bundle"}
                </Badge>
              ) : null}
              {isBundle && product.bundlePricing?.savingsAmount && product.bundlePricing.savingsAmount > 0 ? (
                <Badge className="bg-green-700 text-white font-medium shadow-sm">
                  {locale === "ar" ? "وفّر" : "Save"} {formatPrice(product.bundlePricing.savingsAmount)}
                </Badge>
              ) : null}
              {!isBundle && pricing.hasSale && (
                <Badge className="bg-primary text-white shadow-sm">{t("sale")}</Badge>
              )}
              {product.isBestSeller && (
                <Badge className="flex items-center gap-1 bg-black/85 text-white shadow-sm">
                  <Crown className="h-3 w-3" /> {locale === "ar" ? "الأكثر مبيعًا" : "Best Seller"}
                </Badge>
              )}
              {product.isNew && !isBundle && (
                <Badge className="flex items-center gap-1 bg-white/95 text-primary shadow-sm">
                  <Sparkles className="h-3 w-3" /> {locale === "ar" ? "جديد" : "New"}
                </Badge>
              )}
            </div>

            <WishlistButton
              productId={product.id}
              className="absolute end-2.5 top-2.5 sm:end-3 sm:top-3"
            />

            {outOfStock && (
              <div className="absolute inset-x-0 bottom-0 bg-black/75 px-2 py-1.5 text-center text-[11px] tracking-wide text-white">
                {isBundle && product.outOfStockComponents && product.outOfStockComponents.length > 0
                  ? locale === "ar"
                    ? `غير متوفر (${product.outOfStockComponents.map((c) => localized(c, "productName", locale)).join("، ")})`
                    : `Unavailable (${product.outOfStockComponents.map((c) => c.productName).join(", ")} out of stock)`
                  : "Out of Stock"}
              </div>
            )}

            {!outOfStock && (
              <div className="absolute inset-x-0 bottom-0 hidden translate-y-full flex-col gap-2 bg-white/97 p-3 backdrop-blur-sm transition-transform duration-300 group-hover:translate-y-0 lg:flex">
                {!isBundle && hasMultipleSizes && (
                  <ProductSizeSelector
                    variants={product.variants}
                    selectedId={selectedVariantId}
                    onSelect={setSelectedVariantId}
                    size="sm"
                  />
                )}
                <button
                  type="button"
                  onClick={handleDesktopAdd}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary py-2 text-xs font-medium uppercase tracking-wider text-white transition-colors hover:bg-primary-hover"
                >
                  <ShoppingBag className="h-3.5 w-3.5" /> {isBundle ? "Add Bundle to Bag" : "Add to Bag"}
                </button>
              </div>
            )}
          </div>

          <div className="mt-4 flex flex-1 flex-col px-1 min-w-0">
            <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.18em] text-muted truncate">
              {product.brand && (
                <span className="font-semibold text-primary truncate">
                  {displayBrand}
                </span>
              )}
              {product.brand && product.category && <span>•</span>}
              {product.category && (
                <span className="truncate">{displayCategory}</span>
              )}
            </div>

            <h3 className="mt-1 font-body text-base sm:text-lg leading-snug line-clamp-2 text-black/90 group-hover:text-primary transition-colors">
              {displayName}
            </h3>

            <p className="mt-1 flex items-center gap-1.5 text-xs text-muted truncate">
              {isBundle ? (
                <span className="font-medium text-primary truncate">
                  {product.bundleItems?.length || 0} Products Included
                </span>
              ) : (
                <>
                  {topNote && (
                    <>
                      <span className="truncate">{topNote}</span>
                      <span className="text-black/25 shrink-0">•</span>
                    </>
                  )}
                  {product.skinType && (
                    <>
                      <span className="truncate">{product.skinType}</span>
                      <span className="text-black/25 shrink-0">•</span>
                    </>
                  )}
                  <span className="truncate">
                    {defaultVariant.size}
                    {hasMultipleSizes &&
                      ` (+${product.variants.length - 1} Size${product.variants.length > 2 ? "s" : ""})`}
                  </span>
                </>
              )}
            </p>

            <div className="mt-auto flex items-end justify-between gap-1 pt-3">
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 min-w-0">
                <span className="font-semibold text-primary text-base sm:text-lg whitespace-nowrap">
                  {formatPrice(pricing.price)}
                </span>
                {isBundle && product.bundlePricing?.regularTotal && product.bundlePricing.regularTotal > pricing.price ? (
                  <span className="text-xs text-muted line-through whitespace-nowrap">
                    {formatPrice(product.bundlePricing.regularTotal)}
                  </span>
                ) : (
                  pricing.comparePrice && (
                    <span className="text-xs text-muted line-through whitespace-nowrap">
                      {formatPrice(pricing.comparePrice)}
                    </span>
                  )
                )}
              </div>

              <button
                type="button"
                onClick={handleMobileIconClick}
                disabled={outOfStock}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-white shadow-md transition-all hover:scale-105 hover:bg-primary-hover active:scale-95 disabled:cursor-not-allowed disabled:bg-black/20 disabled:hover:scale-100 sm:h-9 sm:w-9 lg:hidden"
                aria-label={t("quickShop")}
              >
                <ShoppingBag className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </Link>
      </article>

      <QuickShopModal
        open={quickShopOpen}
        onClose={() => setQuickShopOpen(false)}
        product={product}
        onAdd={addVariantToCart}
      />

      <AddedToBagModal
        open={addedOpen}
        onClose={() => setAddedOpen(false)}
        product={product}
        variantId={lastAddedVariantId}
      />
    </>
  );
}
