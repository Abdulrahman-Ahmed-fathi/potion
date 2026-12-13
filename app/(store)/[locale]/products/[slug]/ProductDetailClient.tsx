"use client";

import { useState, useEffect, useRef } from "react";
import { useLocale } from "next-intl";
import { localized, localizeGender, localizeConcentration } from "@/lib/i18n-content";
import { Link } from "@/i18n/routing";
import { motion, AnimatePresence } from "framer-motion";
import toast from "react-hot-toast";
import {
  Minus,
  Plus,
  Copy,
  Share2,
  Sparkles,
  ShieldCheck,
  Truck,
  ArrowRight,
  Package,
} from "lucide-react";
import { SafeImage } from "@/components/store/SafeImage";
import { FragranceNotes } from "@/components/store/FragranceNotes";
import { Breadcrumbs } from "@/components/store/Breadcrumbs";
import { ProductCard } from "@/components/store/ProductCard";
import { ProductCarousel } from "@/components/store/ProductCarousel";
import { ProductSizeSelector } from "@/components/store/ProductSizeSelector";
import { RecentlyViewed, addRecentlyViewed } from "@/components/store/RecentlyViewed";
import { useCartStore } from "@/lib/cart";
import {
  formatPrice,
  parseFragranceNotes,
  parseJsonArray,
} from "@/lib/utils";
import { getDefaultVariant, getInitialVariant, getVariantDisplayPrice } from "@/lib/product-display";
import type { ProductWithCategory } from "@/lib/products";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BRAND_NAME } from "@/lib/brand";
import { storeCopy } from "@/lib/store-copy";

interface ProductDetailClientProps {
  product: ProductWithCategory;
  related: ProductWithCategory[];
  bundlesContaining?: ProductWithCategory[];
}

export function ProductDetailClient({
  product,
  related,
  bundlesContaining = [],
}: ProductDetailClientProps) {
  const isBundle = product.type === "BUNDLE";
  const images = [product.imageUrl, ...parseJsonArray(product.images)].filter(Boolean);
  const [activeImage, setActiveImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [showStickyBar, setShowStickyBar] = useState(false);
  const headerRef = useRef<HTMLDivElement>(null);
  const addItem = useCartStore((s) => s.addItem);

  const defaultVariant = getDefaultVariant(product);
  const [selectedVariantId, setSelectedVariantId] = useState(
    getInitialVariant(product)?.id || defaultVariant?.id || ""
  );

  const selectedVariant =
    product.variants.find((v) => v.id === selectedVariantId) || defaultVariant;

  const pricing = selectedVariant
    ? getVariantDisplayPrice(product, selectedVariant)
    : { price: product.price, comparePrice: null, hasSale: false };

  // Bundle calculations
  const bundlePricing = product.bundlePricing;
  const bundleStock = product.bundleStock ?? (selectedVariant?.stock ?? 0);
  const savingsAmount = bundlePricing?.savingsAmount ?? 0;
  const savingsPercent = bundlePricing?.savingsPercent ?? 0;
  const regularTotal = bundlePricing?.regularTotal ?? (pricing.comparePrice || pricing.price);

  const locale = useLocale();
  const t = (key: Parameters<typeof storeCopy>[1]) => storeCopy(locale, key);
  const displayName = localized(product, "name", locale);
  const displayDescription = localized(product, "description", locale);
  const displayAlt = localized(product, "imageAlt", locale) || displayName;
  const displayBrand = localized(product.brand, "name", locale);
  const displayCategory = localized(product.category, "name", locale);
  const displayFragranceFamily = localized(product, "fragranceFamily", locale);
  const displaySkinType = localized(product, "skinType", locale);
  const displayKeyIngredients = localized(product, "keyIngredients", locale);
  const displayHowToUse = localized(product, "howToUse", locale);

  const effectiveStock = isBundle ? bundleStock : (selectedVariant?.stock ?? 0);

  const notes = parseFragranceNotes(
    localized(product, "notes", locale) ||
      JSON.stringify({
        top: localized(product, "topNotes", locale) ? [localized(product, "topNotes", locale)] : [],
        heart: localized(product, "heartNotes", locale) ? [localized(product, "heartNotes", locale)] : [],
        base: localized(product, "baseNotes", locale) ? [localized(product, "baseNotes", locale)] : [],
      })
  );

  useEffect(() => {
    setQuantity(1);
  }, [selectedVariantId]);

  useEffect(() => {
    if (!selectedVariant) return;
    addRecentlyViewed({
      id: product.id,
      slug: product.slug,
      name: product.name,
      nameAr: product.nameAr ?? null,
      price: isBundle ? product.price : pricing.price,
      imageUrl: product.imageUrl,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product.id]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => setShowStickyBar(!entry.isIntersecting),
      { threshold: 0 }
    );
    if (headerRef.current) observer.observe(headerRef.current);
    return () => observer.disconnect();
  }, []);

  const stockStatus =
    effectiveStock <= 0
      ? { label: locale === "ar" ? "نفد المخزون" : "Out of Stock", color: "text-red-600 bg-red-50 border-red-200" }
      : effectiveStock <= 5
      ? { label: locale === "ar" ? `متبقي ${effectiveStock} فقط` : `Only ${effectiveStock} left`, color: "text-amber-700 bg-amber-50 border-amber-200" }
      : { label: locale === "ar" ? "متوفر" : "In Stock", color: "text-green-700 bg-green-50 border-green-200" };

  const handleAddToCart = () => {
    if (effectiveStock <= 0) {
      toast.error(locale === "ar" ? "هذا المنتج غير متوفر حاليًا" : "This item is currently out of stock");
      return;
    }

    if (isBundle) {
      const bundleVariant = defaultVariant || product.variants[0];
      if (!bundleVariant) {
        toast.error(locale === "ar" ? "تعذر إضافة الباقة إلى السلة" : "Unable to add bundle to cart");
        return;
      }

      addItem({
        productId: product.id,
        variantId: bundleVariant.id,
        size: bundleVariant.size || "Bundle Set",
        name: product.name,
        nameAr: product.nameAr ?? null,
        price: bundlePricing ? bundlePricing.bundlePrice : product.price,
        imageUrl: product.imageUrl,
        slug: product.slug,
        stock: bundleStock,
        quantity,
        isBundle: true,
        regularTotal: bundlePricing?.regularTotal,
        savingsAmount: bundlePricing?.savingsAmount,
        savingsPercent: bundlePricing?.savingsPercent,
        components: product.bundleItems?.map((bi, idx) => ({
          productName: bi.variant.product.name,
          productNameAr: bi.variant.product.nameAr ?? null,
          variantSize: bi.variant.size,
          quantity: bi.quantity,
          regularPrice: bi.variant.price,
          effectivePrice:
            bundlePricing?.lines[idx]?.effectiveUnitPrice ?? bi.variant.price,
        })),
      });
      toast.success(locale === "ar" ? "أُضيفت الباقة إلى السلة" : "Bundle added to cart");
      return;
    }

    if (!selectedVariant || selectedVariant.stock <= 0) {
      toast.error(locale === "ar" ? "الحجم المحدد غير متوفر" : "Selected size is out of stock");
      return;
    }

    const catalogPricing = getVariantDisplayPrice(product, selectedVariant);
    addItem({
      productId: product.id,
      variantId: selectedVariant.id,
      size: selectedVariant.size,
      name: product.name,
      nameAr: product.nameAr ?? null,
      price: catalogPricing.price,
      imageUrl: product.imageUrl,
      slug: product.slug,
      stock: selectedVariant.stock,
      quantity,
    });
    toast.success(locale === "ar" ? "أُضيف المنتج إلى السلة" : "Added to cart");
  };

  const shareWhatsApp = () => {
    const url = window.location.href;
    window.open(
      `https://wa.me/?text=${encodeURIComponent(`${displayName} - ${url}`)}`,
      "_blank"
    );
  };

  const copyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    toast.success(locale === "ar" ? "تم نسخ الرابط" : "Link copied to clipboard");
  };

  return (
    <div className="mx-auto max-w-container px-4 py-8 md:py-12 lg:px-8">
      {/* Breadcrumbs */}
      <div className="mb-6">
        <Breadcrumbs
          items={[
            isBundle
              ? { label: locale === "ar" ? "الباقات" : "Bundles", href: "/bundles" }
              : { label: locale === "ar" ? "المنتجات" : "Products", href: "/products" },
            ...(product.brand
              ? [{ label: displayBrand, href: `/brands/${product.brand.slug}` }]
              : []),
            { label: displayName },
          ]}
        />
      </div>

      <div className="grid gap-10 lg:grid-cols-[1.1fr_1.3fr] lg:gap-14">
        {/* Left: Product Media Gallery */}
        <div>
          <div className="relative aspect-[3/4] overflow-hidden rounded-3xl bg-blush shadow-luxury-sm">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeImage}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
                className="absolute inset-0"
              >
                <SafeImage
                  src={images[activeImage] || product.imageUrl}
                  alt={displayAlt}
                  fill
                  className="object-cover"
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  priority
                />
              </motion.div>
            </AnimatePresence>

            {/* Overlaid Badges */}
            <div className="absolute top-4 start-4 flex flex-col gap-2">
              {isBundle ? (
                <span className="rounded-full bg-primary px-3 py-1 text-xs font-bold uppercase tracking-wider text-primary shadow-sm">
                  {locale === "ar" ? "باقة مختارة" : "Curated Bundle"}
                </span>
              ) : null}
              {isBundle && savingsAmount > 0 && (
                <span className="rounded-full bg-green-700 px-3 py-1 text-xs font-semibold text-white shadow-sm">
                  {locale === "ar" ? "وفّر" : "Save"} {formatPrice(savingsAmount)} ({savingsPercent}%)
                </span>
              )}
              {!isBundle && pricing.hasSale && (
                <span className="rounded-full bg-primary px-3 py-1 text-xs font-medium text-white shadow-sm">
                  {locale === "ar" ? "تخفيض" : "Sale"}
                </span>
              )}
              {product.isBestSeller && (
                <span className="rounded-full bg-stone-900 px-3 py-1 text-xs font-medium text-primary shadow-sm">
                  {locale === "ar" ? "الأكثر مبيعًا" : "Bestseller"}
                </span>
              )}
            </div>
          </div>

          {/* Thumbnails */}
          {images.length > 1 && (
            <div className="mt-4 flex gap-3 overflow-x-auto pb-1 scrollbar-none">
              {images.map((img, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setActiveImage(i)}
                  className={`relative h-20 w-16 shrink-0 overflow-hidden rounded-xl border-2 transition-all ${
                    i === activeImage
                      ? "border-brown ring-2 ring-brown/20 scale-102"
                      : "border-transparent opacity-75 hover:opacity-100"
                  }`}
                >
                  <SafeImage
                    src={img}
                    alt={`${displayAlt} ${i + 1}`}
                    fill
                    className="object-cover"
                    sizes="64px"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Product Details & Purchase Actions */}
        <div ref={headerRef} className="flex flex-col">
          {/* Brand & Type Meta */}
          <div className="flex flex-wrap items-center gap-2 mb-2">
            {product.brand && (
              <Link
                href={`/brands/${product.brand.slug}`}
                className="text-xs font-bold uppercase tracking-widest text-primary hover:text-primary transition-colors"
              >
                {displayBrand}
              </Link>
            )}
            {product.type && (
              <>
                <span className="text-stone-300">•</span>
                <span className="text-xs font-medium uppercase tracking-wider text-stone-500">
                  {product.type === "PERFUME"
                    ? (locale === "ar" ? "عطور" : "Perfume")
                    : product.type === "SKINCARE"
                    ? (locale === "ar" ? "العناية بالبشرة" : "Skincare")
                    : product.type === "HAIRCARE"
                    ? (locale === "ar" ? "العناية بالشعر" : "Haircare")
                    : product.type === "BODYCARE"
                    ? (locale === "ar" ? "العناية بالجسم" : "Body Care")
                    : product.type === "BUNDLE"
                    ? (locale === "ar" ? "باقة فاخرة" : "Luxury Bundle")
                    : (locale === "ar" ? "منتج" : "Product")}
                </span>
              </>
            )}
            {product.category && (
              <>
                <span className="text-stone-300">•</span>
                <span className="text-xs text-stone-500">{displayCategory}</span>
              </>
            )}
          </div>

          {/* Title */}
          <h1 className="font-sans text-3xl sm:text-4xl lg:text-5xl text-primary tracking-tight">
            {displayName}
          </h1>

          {/* Subtitle / Gender / Volume */}
          <p className="mt-1 text-sm text-stone-500">
            {product.gender && product.gender !== "All"
              ? localizeGender(product.gender, locale)
              : isBundle
              ? (locale === "ar" ? "مجموعة فاخرة متكاملة" : "Complete Luxury Collection")
              : (locale === "ar" ? "تركيبة مميزة" : "Signature Formulation")}
            {!isBundle && selectedVariant?.size && ` — ${selectedVariant.size}`}
          </p>

          {/* Price Header */}
          <div dir="ltr" className="mt-5 flex flex-wrap items-baseline gap-3 rounded-2xl border border-line/70 bg-canvas/40 p-4">
            <span className="font-sans text-3xl font-bold text-primary">
              {formatPrice(isBundle ? product.price : pricing.price)}
            </span>
            {isBundle && regularTotal > product.price && (
              <span className="text-lg text-muted line-through">
                {formatPrice(regularTotal)}
              </span>
            )}
            {!isBundle && pricing.comparePrice && (
              <span className="text-lg text-muted line-through">
                {formatPrice(pricing.comparePrice)}
              </span>
            )}
            {isBundle && savingsAmount > 0 && (
              <Badge className="bg-green-700 text-white font-medium">
                {locale === "ar" ? "وفر" : "Save"} {formatPrice(savingsAmount)} ({savingsPercent}٪)
              </Badge>
            )}
            {!isBundle && pricing.hasSale && (
              <Badge className="bg-primary text-white">{t("sale")}</Badge>
            )}
          </div>

          {/* Short Description */}
          {displayDescription && (
            <p className="mt-5 text-sm sm:text-base leading-relaxed text-stone-700">
              {displayDescription}
            </p>
          )}

          {/* BUNDLE SPECIFIC SECTION: Component Breakdown */}
          {isBundle && product.bundleItems && product.bundleItems.length > 0 && (
            <div className="mt-8 rounded-2xl border border-line/30 bg-canvas/60 p-5">
              <div className="flex items-center justify-between mb-3 border-b border-line/60 pb-2">
                <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-primary">
                  <Package className="h-4 w-4 text-primary" /> {locale === "ar" ? "محتويات هذه الباقة" : "Included in This Bundle"} ({product.bundleItems.length})
                </span>
                <span className="text-[11px] text-stone-500">{locale === "ar" ? "تم تطبيق الخصم بالتناسب" : "Proportional Discount Applied"}</span>
              </div>

              <div className="space-y-3">
                {product.bundleItems.map((item, idx) => {
                  const compEffectivePrice = bundlePricing?.lines[idx]?.effectiveUnitPrice;
                  return (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-line/50 bg-canvas p-3 shadow-2xs"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-blush/50 border border-line/60">
                          <SafeImage
                            src={item.variant.product.imageUrl}
                            alt={localized(item.variant.product, "name", locale)}
                            fill
                            className="object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-primary truncate">
                            {item.quantity > 1 ? `${item.quantity}x ` : ""}
                            {localized(item.variant.product, "name", locale)}
                          </p>
                          <p className="text-xs text-stone-500">
                            {item.variant.size} • {locale === "ar" ? "سعر القطعة:" : "Individual:"} {formatPrice(item.variant.price)}
                          </p>
                        </div>
                      </div>

                      {compEffectivePrice != null && (
                        <div className="text-end shrink-0">
                          <span className="block text-xs font-bold text-primary">
                            {formatPrice(compEffectivePrice)}
                          </span>
                          <span className="block text-[10px] text-green-700 font-medium">
                            {locale === "ar" ? "سعر الباقة" : "Bundle Price"}
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="mt-4 flex items-center gap-2 rounded-lg bg-blush/30 p-2.5 text-xs text-stone-600">
                <ShieldCheck className="h-4 w-4 text-primary shrink-0" />
                <span>
                  {locale === "ar" ? "سعر كل منتج في هذه الباقة أقل من شرائه منفردًا." : "Every product in this bundle costs less than buying it alone."}
                </span>
              </div>
            </div>
          )}

          {/* NON-BUNDLE: Size / Variant Selector */}
          {!isBundle && product.variants.length > 0 && (
            <div className="mt-8">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-primary">
                  {t("selectSize")}
                </span>
                {selectedVariant && (
                  <span className="text-xs text-stone-500">
                    {locale === "ar" ? "المحدد:" : "Selected:"} <strong>{selectedVariant.size}</strong>
                  </span>
                )}
              </div>
              <ProductSizeSelector
                variants={product.variants}
                selectedId={selectedVariantId}
                onSelect={setSelectedVariantId}
                size="lg"
                className="grid-cols-2 sm:grid-cols-3"
              />
            </div>
          )}

          {/* Fragrance Notes Component */}
          {product.type === "PERFUME" && (notes.top.length > 0 || notes.base.length > 0) && (
            <div className="mt-8 pt-6 border-t border-line/60">
              <FragranceNotes notes={notes} />
            </div>
          )}

          {/* Stock Status & Quantity & Add to Cart */}
          <div className="mt-8 pt-6 border-t border-line/60">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
              <div className="flex items-center gap-3">
                <span className="text-xs font-bold uppercase tracking-wider text-stone-600">
                  {t("quantity")}
                </span>
                <div dir="ltr" className="flex items-center rounded-xl border border-line bg-canvas">
                  <button
                    type="button"
                    className="p-2 text-stone-600 hover:text-primary disabled:opacity-30"
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    disabled={quantity <= 1}
                    aria-label={locale === "ar" ? "تقليل الكمية" : "Decrease quantity"}
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="w-10 text-center font-medium text-sm">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    className="p-2 text-stone-600 hover:text-primary disabled:opacity-30"
                    onClick={() =>
                      setQuantity(Math.min(quantity + 1, effectiveStock, 10))
                    }
                    disabled={quantity >= effectiveStock || quantity >= 10}
                    aria-label={locale === "ar" ? "زيادة الكمية" : "Increase quantity"}
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${stockStatus.color}`}
              >
                <span>{stockStatus.label}</span>
              </div>
            </div>

            <Button
              className="w-full h-13 text-base font-semibold bg-primary text-white hover:bg-primary/90 shadow-luxury-sm rounded-xl transition-all"
              size="lg"
              onClick={handleAddToCart}
              disabled={effectiveStock <= 0}
            >
              {isBundle ? (locale === "ar" ? "أضف الباقة إلى السلة" : "Add Bundle to Cart") : t("addToCart")} —{" "}
              {formatPrice((isBundle ? product.price : pricing.price) * quantity)}
            </Button>
          </div>

          {/* Trust Guarantees */}
          <div className="mt-6 grid grid-cols-2 gap-3 text-xs text-stone-600">
            <div className="flex items-center gap-2 rounded-xl border border-line/60 bg-canvas/30 p-2.5">
              <ShieldCheck className="h-4 w-4 text-primary shrink-0" />
              <span>{t("cashOnly")}</span>
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-line/60 bg-canvas/30 p-2.5">
              <Truck className="h-4 w-4 text-primary shrink-0" />
              <span>{t("deliveryEgypt")}</span>
            </div>
          </div>

          {/* Social Share & Copy */}
          <div className="mt-4 flex gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={copyLink}
              className="flex-1 border-line text-xs text-stone-600 hover:bg-blush/40"
            >
              <Copy className="me-1.5 h-3.5 w-3.5" /> {locale === "ar" ? "نسخ الرابط" : "Copy Link"}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={shareWhatsApp}
              className="flex-1 border-line text-xs text-stone-600 hover:bg-blush/40"
            >
              <Share2 className="me-1.5 h-3.5 w-3.5" /> {locale === "ar" ? "مشاركة عبر واتساب" : "Share via WhatsApp"}
            </Button>
          </div>

          {/* "ALSO AVAILABLE IN THESE BUNDLES" Callout */}
          {bundlesContaining.length > 0 && (
            <div className="mt-8 rounded-2xl border border-line bg-gradient-to-br from-cream via-cream to-gold/10 p-5 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-primary">
                  <Sparkles className="h-4 w-4 text-primary" /> {locale === "ar" ? "اختر باقة ووفر" : "Upgrade to a Bundle & Save"}
                </span>
                <span className="text-[11px] font-medium text-green-700">
                  {locale === "ar" ? "قيمة أفضل" : "Better Value"}
                </span>
              </div>
              <p className="text-xs text-stone-600 mb-4">
                {locale === "ar" ? "هذا المنتج متوفر أيضًا ضمن باقات مختارة بسعر أقل من شراء المنتجات منفردة:" : "This product is also part of curated value sets where each item costs less than purchasing alone:"}
              </p>
              <div className="space-y-2.5">
                {bundlesContaining.map((bundle) => {
                  const bPricing = bundle.bundlePricing;
                  return (
                    <div
                      key={bundle.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-line bg-white p-3 shadow-2xs"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-blush">
                          <SafeImage
                            src={bundle.imageUrl}
                            alt={localized(bundle, "name", locale)}
                            fill
                            className="object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <Link
                            href={`/products/${bundle.slug}`}
                            className="text-sm font-semibold text-primary hover:text-primary transition-colors truncate block"
                          >
                            {localized(bundle, "name", locale)}
                          </Link>
                          {bPricing?.savingsAmount && bPricing.savingsAmount > 0 && (
                            <span className="text-[11px] text-green-700 font-medium">
                              {locale === "ar" ? "وفر" : "Save"} {formatPrice(bPricing.savingsAmount)} ({bPricing.savingsPercent}٪)
                            </span>
                          )}
                        </div>
                      </div>

                      <Link
                        href={`/products/${bundle.slug}`}
                        className="rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-white hover:bg-primary/90 transition-colors shrink-0"
                      >
                        {locale === "ar" ? "عرض الباقة" : "View Bundle"}
                      </Link>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Tabs: Specifications & Policies */}
      <div className="mt-16">
        <Tabs defaultValue="details">
          <TabsList className="w-full h-auto flex-wrap bg-blush/60 p-1 rounded-xl">
            <TabsTrigger value="details" className="min-w-0 flex-1 whitespace-normal px-2 text-center rounded-lg text-xs font-medium sm:px-4">
              {t("productDetails")}
            </TabsTrigger>
            {product.type === "PERFUME" && (
              <TabsTrigger value="fragrance" className="min-w-0 flex-1 whitespace-normal px-2 text-center rounded-lg text-xs font-medium sm:px-4">
                {t("fragranceProfile")}
              </TabsTrigger>
            )}
            {(product.type === "SKINCARE" ||
              product.type === "HAIRCARE" ||
              product.type === "BODYCARE") && (
              <TabsTrigger value="care" className="min-w-0 flex-1 whitespace-normal px-2 text-center rounded-lg text-xs font-medium sm:px-4">
                {locale === "ar" ? "طريقة الاستخدام والمكونات" : "Application & Ingredients"}
              </TabsTrigger>
            )}
            <TabsTrigger value="shipping" className="min-w-0 flex-1 whitespace-normal px-2 text-center rounded-lg text-xs font-medium sm:px-4">
              {t("shippingCod")}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="details" className="mt-6 rounded-2xl border border-line/60 bg-canvas p-6">
            <h3 className="font-sans text-xl text-primary mb-3">{locale === "ar" ? `عن ${displayName}` : `About ${displayName}`}</h3>
            <p className="text-sm text-stone-700 leading-relaxed whitespace-pre-line">
              {displayDescription || (locale === "ar" ? "صُنع بعناية فائقة مع ضمان الأصالة." : "Crafted with refined precision and verified authenticity.")}
            </p>
          </TabsContent>

          {product.type === "PERFUME" && (
            <TabsContent value="fragrance" className="mt-6 rounded-2xl border border-line/60 bg-canvas p-6">
              <h3 className="font-sans text-xl text-primary mb-4">{locale === "ar" ? "تركيبة العطر" : "Fragrance Architecture"}</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                {product.concentration && (
                  <div className="rounded-xl bg-blush/30 p-3">
                    <span className="block text-xs uppercase tracking-wider text-stone-500">
                      {t("concentration")}
                    </span>
                    <span className="font-semibold text-primary mt-0.5 block">
                      {localizeConcentration(product.concentration, locale)}
                    </span>
                  </div>
                )}
                {displayFragranceFamily && (
                  <div className="rounded-xl bg-blush/30 p-3">
                    <span className="block text-xs uppercase tracking-wider text-stone-500">
                      {t("fragranceFamily")}
                    </span>
                    <span className="font-semibold text-primary mt-0.5 block">
                      {displayFragranceFamily}
                    </span>
                  </div>
                )}
              </div>
            </TabsContent>
          )}

          {(product.type === "SKINCARE" ||
            product.type === "HAIRCARE" ||
            product.type === "BODYCARE") && (
            <TabsContent value="care" className="mt-6 rounded-2xl border border-line/60 bg-canvas p-6 space-y-4">
              <h3 className="font-sans text-xl text-primary">{t("careGuide")}</h3>
              {displaySkinType && (
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-primary">
                    {locale === "ar" ? "نوع البشرة أو الشعر" : "Target Skin / Hair Type"}
                  </h4>
                  <p className="mt-1 text-sm text-stone-700">{displaySkinType}</p>
                </div>
              )}
              {displayKeyIngredients && (
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-primary">
                    {locale === "ar" ? "المكونات الفعالة" : "Key Active Ingredients"}
                  </h4>
                  <p className="mt-1 text-sm text-stone-700">{displayKeyIngredients}</p>
                </div>
              )}
              {displayHowToUse && (
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-primary">
                    {locale === "ar" ? "طريقة الاستخدام" : "How to Use"}
                  </h4>
                  <p className="mt-1 text-sm text-stone-700 leading-relaxed whitespace-pre-line">
                    {displayHowToUse}
                  </p>
                </div>
              )}
            </TabsContent>
          )}

          <TabsContent value="shipping" className="mt-6 rounded-2xl border border-line/60 bg-canvas p-6">
            <h3 className="font-sans text-xl text-primary mb-3">{locale === "ar" ? "سياسة التوصيل والدفع" : "Delivery & Payment Policy"}</h3>
            <div className="space-y-3 text-sm text-stone-700 leading-relaxed">
              <p>
                <strong>{locale === "ar" ? "الدفع نقدًا عند الاستلام فقط:" : "Cash on Delivery (COD) Only:"}</strong> {locale === "ar" ? "ادفع عند استلام طلبك، ويمكنك معاينة الطرد قبل الدفع لمندوب التوصيل." : "You only pay upon receipt at your doorstep. Inspect your package before handing payment to the courier."}
              </p>
              <p>
                <strong>{locale === "ar" ? "التوصيل إلى جميع أنحاء مصر:" : "Egypt-Wide Shipping:"}</strong> {locale === "ar" ? "تُشحن الطلبات من مركزنا في القاهرة وتصل خلال 2–4 أيام عمل. تُحسب رسوم الشحن حسب المحافظة عند إتمام الطلب." : "Orders are dispatched directly from our Cairo hub and arrive within 2–4 business days. Shipping rates are calculated per governorate at checkout."}
              </p>
              <p>
                <strong>{locale === "ar" ? "ضمان الأصالة:" : "Authenticity Guarantee:"}</strong> {locale === "ar" ? `كل منتج من ${BRAND_NAME} أصلي ومختوم ومحفوظ بعناية.` : `Every item sold at ${BRAND_NAME} is 100% authentic, sealed, and handled in climate-controlled conditions.`}
              </p>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="mt-16 border-t border-line/50 pt-16">
          <div className="mb-8 flex items-center justify-between">
            <h2 className="font-sans text-2xl md:text-3xl text-primary">
              {locale === "ar" ? "قد يعجبك أيضًا" : "You May Also Like"}
            </h2>
            <Link
              href="/products"
              className="text-xs font-bold uppercase tracking-wider text-primary hover:text-primary transition-colors flex items-center gap-1"
            >
              <span>{t("viewAll")}</span>
              <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
            </Link>
          </div>
          <ProductCarousel>
            {related.map((p, i) => (
              <div
                key={p.id}
                className="w-[68%] shrink-0 snap-start sm:w-[42%] lg:w-[260px]"
              >
                <ProductCard product={p} index={i} />
              </div>
            ))}
          </ProductCarousel>
        </section>
      )}

      {/* Recently Viewed */}
      <RecentlyViewed currentId={product.id} />

      {/* Mobile Sticky Action Bar */}
      {showStickyBar && (
        <motion.div
          initial={{ y: 100 }}
          animate={{ y: 0 }}
          className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between border-t border-line bg-canvas p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] md:hidden shadow-luxury"
        >
          <div>
            <span className="font-sans text-xl font-bold text-primary">
              {formatPrice((isBundle ? product.price : pricing.price) * quantity)}
            </span>
            {!isBundle && selectedVariant?.size && (
              <span className="ms-2 text-xs text-stone-500">
                ({selectedVariant.size})
              </span>
            )}
          </div>
          <Button
            onClick={handleAddToCart}
            disabled={effectiveStock <= 0}
            className="bg-primary text-white hover:bg-primary/90 font-medium px-5"
          >
            {isBundle ? (locale === "ar" ? "أضف الباقة" : "Add Bundle") : t("addToCart")}
          </Button>
        </motion.div>
      )}
    </div>
  );
}
