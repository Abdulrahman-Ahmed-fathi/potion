"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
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
import {
  getDefaultVariant,
  getInitialVariant,
  getVariantDisplayPrice,
  type ProductWithCategory,
} from "@/lib/products";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BRAND_NAME } from "@/lib/brand";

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

  const effectiveStock = isBundle ? bundleStock : (selectedVariant?.stock ?? 0);

  const notes = parseFragranceNotes(
    product.notes ||
      JSON.stringify({
        top: product.topNotes ? [product.topNotes] : [],
        heart: product.heartNotes ? [product.heartNotes] : [],
        base: product.baseNotes ? [product.baseNotes] : [],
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
      ? { label: "Out of Stock", color: "text-red-600 bg-red-50 border-red-200" }
      : effectiveStock <= 5
      ? { label: `Only ${effectiveStock} left`, color: "text-amber-700 bg-amber-50 border-amber-200" }
      : { label: "In Stock", color: "text-green-700 bg-green-50 border-green-200" };

  const handleAddToCart = () => {
    if (effectiveStock <= 0) {
      toast.error("This item is currently out of stock");
      return;
    }

    if (isBundle) {
      const bundleVariant = defaultVariant || product.variants[0];
      if (!bundleVariant) {
        toast.error("Unable to add bundle to cart");
        return;
      }

      addItem({
        productId: product.id,
        variantId: bundleVariant.id,
        size: bundleVariant.size || "Bundle Set",
        name: product.name,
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
          variantSize: bi.variant.size,
          quantity: bi.quantity,
          regularPrice: bi.variant.price,
          effectivePrice:
            bundlePricing?.lines[idx]?.effectiveUnitPrice ?? bi.variant.price,
        })),
      });
      toast.success("Bundle added to cart");
      return;
    }

    if (!selectedVariant || selectedVariant.stock <= 0) {
      toast.error("Selected size is out of stock");
      return;
    }

    const catalogPricing = getVariantDisplayPrice(product, selectedVariant);
    addItem({
      productId: product.id,
      variantId: selectedVariant.id,
      size: selectedVariant.size,
      name: product.name,
      price: catalogPricing.price,
      imageUrl: product.imageUrl,
      slug: product.slug,
      stock: selectedVariant.stock,
      quantity,
    });
    toast.success("Added to cart");
  };

  const shareWhatsApp = () => {
    const url = window.location.href;
    window.open(
      `https://wa.me/?text=${encodeURIComponent(`${product.name} - ${url}`)}`,
      "_blank"
    );
  };

  const copyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    toast.success("Link copied to clipboard");
  };

  return (
    <div className="mx-auto max-w-container px-4 py-8 md:py-12 lg:px-8">
      {/* Breadcrumbs */}
      <div className="mb-6">
        <Breadcrumbs
          items={[
            isBundle
              ? { label: "Bundles", href: "/bundles" }
              : { label: "Products", href: "/products" },
            ...(product.brand
              ? [{ label: product.brand.name, href: `/brands/${product.brand.slug}` }]
              : []),
            { label: product.name },
          ]}
        />
      </div>

      <div className="grid gap-10 lg:grid-cols-[1.1fr_1.3fr] lg:gap-14">
        {/* Left: Product Media Gallery */}
        <div>
          <div className="relative aspect-[3/4] overflow-hidden rounded-3xl bg-cream-dark shadow-luxury-sm">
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
                  alt={product.name}
                  fill
                  className="object-cover"
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  priority
                />
              </motion.div>
            </AnimatePresence>

            {/* Overlaid Badges */}
            <div className="absolute top-4 left-4 flex flex-col gap-2">
              {isBundle ? (
                <span className="rounded-full bg-gold px-3 py-1 text-xs font-bold uppercase tracking-wider text-brown shadow-sm">
                  Curated Bundle
                </span>
              ) : null}
              {isBundle && savingsAmount > 0 && (
                <span className="rounded-full bg-green-700 px-3 py-1 text-xs font-semibold text-white shadow-sm">
                  Save {formatPrice(savingsAmount)} ({savingsPercent}%)
                </span>
              )}
              {!isBundle && pricing.hasSale && (
                <span className="rounded-full bg-brown px-3 py-1 text-xs font-medium text-cream shadow-sm">
                  Sale
                </span>
              )}
              {product.isBestSeller && (
                <span className="rounded-full bg-stone-900 px-3 py-1 text-xs font-medium text-gold shadow-sm">
                  Bestseller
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
                    alt={`${product.name} ${i + 1}`}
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
                className="text-xs font-bold uppercase tracking-widest text-brown hover:text-gold transition-colors"
              >
                {product.brand.name}
              </Link>
            )}
            {product.type && (
              <>
                <span className="text-stone-300">•</span>
                <span className="text-xs font-medium uppercase tracking-wider text-stone-500">
                  {product.type === "PERFUME"
                    ? "Perfume"
                    : product.type === "SKINCARE"
                    ? "Skincare"
                    : product.type === "HAIRCARE"
                    ? "Haircare"
                    : product.type === "BODYCARE"
                    ? "Body Care"
                    : product.type === "BUNDLE"
                    ? "Luxury Bundle"
                    : "Product"}
                </span>
              </>
            )}
            {product.category && (
              <>
                <span className="text-stone-300">•</span>
                <span className="text-xs text-stone-500">{product.category.name}</span>
              </>
            )}
          </div>

          {/* Title */}
          <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl text-brown tracking-tight">
            {product.name}
          </h1>

          {/* Subtitle / Gender / Volume */}
          <p className="mt-1 text-sm text-stone-500">
            {product.gender && product.gender !== "All"
              ? product.gender === "Unisex"
                ? "Unisex Fragrance"
                : `Designed for ${product.gender}`
              : isBundle
              ? "Complete Luxury Collection"
              : "Signature Formulation"}
            {!isBundle && selectedVariant?.size && ` — ${selectedVariant.size}`}
          </p>

          {/* Price Header */}
          <div className="mt-5 flex flex-wrap items-baseline gap-3 rounded-2xl border border-cream-dark/70 bg-cream/40 p-4">
            <span className="font-serif text-3xl font-bold text-brown">
              {formatPrice(isBundle ? product.price : pricing.price)}
            </span>
            {isBundle && regularTotal > product.price && (
              <span className="text-lg text-stone-400 line-through">
                {formatPrice(regularTotal)}
              </span>
            )}
            {!isBundle && pricing.comparePrice && (
              <span className="text-lg text-stone-400 line-through">
                {formatPrice(pricing.comparePrice)}
              </span>
            )}
            {isBundle && savingsAmount > 0 && (
              <Badge className="bg-green-700 text-white font-medium">
                Save {formatPrice(savingsAmount)} ({savingsPercent}%)
              </Badge>
            )}
            {!isBundle && pricing.hasSale && (
              <Badge className="bg-brown text-cream">Sale</Badge>
            )}
          </div>

          {/* Short Description */}
          {product.description && (
            <p className="mt-5 text-sm sm:text-base leading-relaxed text-stone-700">
              {product.description}
            </p>
          )}

          {/* BUNDLE SPECIFIC SECTION: Component Breakdown */}
          {isBundle && product.bundleItems && product.bundleItems.length > 0 && (
            <div className="mt-8 rounded-2xl border border-gold/30 bg-cream/60 p-5">
              <div className="flex items-center justify-between mb-3 border-b border-cream-dark/60 pb-2">
                <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brown">
                  <Package className="h-4 w-4 text-gold" /> Included in This Bundle ({product.bundleItems.length})
                </span>
                <span className="text-[11px] text-stone-500">Proportional Discount Applied</span>
              </div>

              <div className="space-y-3">
                {product.bundleItems.map((item, idx) => {
                  const compEffectivePrice = bundlePricing?.lines[idx]?.effectiveUnitPrice;
                  return (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-cream-dark/50 bg-cream p-3 shadow-2xs"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-cream-dark/50 border border-cream-dark/60">
                          <SafeImage
                            src={item.variant.product.imageUrl}
                            alt={item.variant.product.name}
                            fill
                            className="object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-brown truncate">
                            {item.quantity > 1 ? `${item.quantity}x ` : ""}
                            {item.variant.product.name}
                          </p>
                          <p className="text-xs text-stone-500">
                            {item.variant.size} • Individual: {formatPrice(item.variant.price)}
                          </p>
                        </div>
                      </div>

                      {compEffectivePrice != null && (
                        <div className="text-right shrink-0">
                          <span className="block text-xs font-bold text-brown">
                            {formatPrice(compEffectivePrice)}
                          </span>
                          <span className="block text-[10px] text-green-700 font-medium">
                            Bundle Price
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="mt-4 flex items-center gap-2 rounded-lg bg-cream-dark/30 p-2.5 text-xs text-stone-600">
                <ShieldCheck className="h-4 w-4 text-gold shrink-0" />
                <span>
                  Every product in this bundle costs less than buying it alone.
                </span>
              </div>
            </div>
          )}

          {/* NON-BUNDLE: Size / Variant Selector */}
          {!isBundle && product.variants.length > 0 && (
            <div className="mt-8">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-brown">
                  Select Size / Volume
                </span>
                {selectedVariant && (
                  <span className="text-xs text-stone-500">
                    Selected: <strong>{selectedVariant.size}</strong>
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
            <div className="mt-8 pt-6 border-t border-cream-dark/60">
              <FragranceNotes notes={notes} />
            </div>
          )}

          {/* Stock Status & Quantity & Add to Cart */}
          <div className="mt-8 pt-6 border-t border-cream-dark/60">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
              <div className="flex items-center gap-3">
                <span className="text-xs font-bold uppercase tracking-wider text-stone-600">
                  Quantity
                </span>
                <div className="flex items-center rounded-xl border border-cream-dark bg-cream">
                  <button
                    type="button"
                    className="p-2 text-stone-600 hover:text-brown disabled:opacity-30"
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    disabled={quantity <= 1}
                    aria-label="Decrease quantity"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="w-10 text-center font-medium text-sm">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    className="p-2 text-stone-600 hover:text-brown disabled:opacity-30"
                    onClick={() =>
                      setQuantity(Math.min(quantity + 1, effectiveStock, 10))
                    }
                    disabled={quantity >= effectiveStock || quantity >= 10}
                    aria-label="Increase quantity"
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
              className="w-full h-13 text-base font-semibold bg-brown text-cream hover:bg-brown/90 shadow-luxury-sm rounded-xl transition-all"
              size="lg"
              onClick={handleAddToCart}
              disabled={effectiveStock <= 0}
            >
              {isBundle ? "Add Bundle to Cart" : "Add to Cart"} —{" "}
              {formatPrice((isBundle ? product.price : pricing.price) * quantity)}
            </Button>
          </div>

          {/* Trust Guarantees */}
          <div className="mt-6 grid grid-cols-2 gap-3 text-xs text-stone-600">
            <div className="flex items-center gap-2 rounded-xl border border-cream-dark/60 bg-cream/30 p-2.5">
              <ShieldCheck className="h-4 w-4 text-gold shrink-0" />
              <span>Cash on delivery only</span>
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-cream-dark/60 bg-cream/30 p-2.5">
              <Truck className="h-4 w-4 text-gold shrink-0" />
              <span>2–4 days delivery in Egypt</span>
            </div>
          </div>

          {/* Social Share & Copy */}
          <div className="mt-4 flex gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={copyLink}
              className="flex-1 border-cream-dark text-xs text-stone-600 hover:bg-cream-dark/40"
            >
              <Copy className="me-1.5 h-3.5 w-3.5" /> Copy Link
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={shareWhatsApp}
              className="flex-1 border-cream-dark text-xs text-stone-600 hover:bg-cream-dark/40"
            >
              <Share2 className="me-1.5 h-3.5 w-3.5" /> Share via WhatsApp
            </Button>
          </div>

          {/* "ALSO AVAILABLE IN THESE BUNDLES" Callout */}
          {bundlesContaining.length > 0 && (
            <div className="mt-8 rounded-2xl border border-gold/40 bg-gradient-to-br from-cream via-cream to-gold/10 p-5 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brown">
                  <Sparkles className="h-4 w-4 text-gold" /> Upgrade to a Bundle & Save
                </span>
                <span className="text-[11px] font-medium text-green-700">
                  Better Value
                </span>
              </div>
              <p className="text-xs text-stone-600 mb-4">
                This product is also part of curated value sets where each item costs less than purchasing alone:
              </p>
              <div className="space-y-2.5">
                {bundlesContaining.map((bundle) => {
                  const bPricing = bundle.bundlePricing;
                  return (
                    <div
                      key={bundle.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-cream-dark bg-white p-3 shadow-2xs"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-cream-dark">
                          <SafeImage
                            src={bundle.imageUrl}
                            alt={bundle.name}
                            fill
                            className="object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <Link
                            href={`/products/${bundle.slug}`}
                            className="text-sm font-semibold text-brown hover:text-gold transition-colors truncate block"
                          >
                            {bundle.name}
                          </Link>
                          {bPricing?.savingsAmount && bPricing.savingsAmount > 0 && (
                            <span className="text-[11px] text-green-700 font-medium">
                              Save {formatPrice(bPricing.savingsAmount)} ({bPricing.savingsPercent}%)
                            </span>
                          )}
                        </div>
                      </div>

                      <Link
                        href={`/products/${bundle.slug}`}
                        className="rounded-lg bg-brown px-3 py-1.5 text-xs font-medium text-cream hover:bg-brown/90 transition-colors shrink-0"
                      >
                        View Bundle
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
          <TabsList className="bg-cream-dark/60 p-1 rounded-xl">
            <TabsTrigger value="details" className="rounded-lg text-xs font-medium">
              Product Details
            </TabsTrigger>
            {product.type === "PERFUME" && (
              <TabsTrigger value="fragrance" className="rounded-lg text-xs font-medium">
                Fragrance Profile
              </TabsTrigger>
            )}
            {(product.type === "SKINCARE" ||
              product.type === "HAIRCARE" ||
              product.type === "BODYCARE") && (
              <TabsTrigger value="care" className="rounded-lg text-xs font-medium">
                Application & Ingredients
              </TabsTrigger>
            )}
            <TabsTrigger value="shipping" className="rounded-lg text-xs font-medium">
              Shipping & COD
            </TabsTrigger>
          </TabsList>

          <TabsContent value="details" className="mt-6 rounded-2xl border border-cream-dark/60 bg-cream p-6">
            <h3 className="font-serif text-xl text-brown mb-3">About {product.name}</h3>
            <p className="text-sm text-stone-700 leading-relaxed whitespace-pre-line">
              {product.description || "Crafted with refined precision and verified authenticity."}
            </p>
          </TabsContent>

          {product.type === "PERFUME" && (
            <TabsContent value="fragrance" className="mt-6 rounded-2xl border border-cream-dark/60 bg-cream p-6">
              <h3 className="font-serif text-xl text-brown mb-4">Fragrance Architecture</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                {product.concentration && (
                  <div className="rounded-xl bg-cream-dark/30 p-3">
                    <span className="block text-xs uppercase tracking-wider text-stone-500">
                      Concentration
                    </span>
                    <span className="font-semibold text-brown mt-0.5 block">
                      {product.concentration}
                    </span>
                  </div>
                )}
                {product.fragranceFamily && (
                  <div className="rounded-xl bg-cream-dark/30 p-3">
                    <span className="block text-xs uppercase tracking-wider text-stone-500">
                      Fragrance Family
                    </span>
                    <span className="font-semibold text-brown mt-0.5 block">
                      {product.fragranceFamily}
                    </span>
                  </div>
                )}
              </div>
            </TabsContent>
          )}

          {(product.type === "SKINCARE" ||
            product.type === "HAIRCARE" ||
            product.type === "BODYCARE") && (
            <TabsContent value="care" className="mt-6 rounded-2xl border border-cream-dark/60 bg-cream p-6 space-y-4">
              <h3 className="font-serif text-xl text-brown">Care Guide & Formulation</h3>
              {product.skinType && (
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-brown">
                    Target Skin / Hair Type
                  </h4>
                  <p className="mt-1 text-sm text-stone-700">{product.skinType}</p>
                </div>
              )}
              {product.keyIngredients && (
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-brown">
                    Key Active Ingredients
                  </h4>
                  <p className="mt-1 text-sm text-stone-700">{product.keyIngredients}</p>
                </div>
              )}
              {product.howToUse && (
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-brown">
                    How to Use
                  </h4>
                  <p className="mt-1 text-sm text-stone-700 leading-relaxed whitespace-pre-line">
                    {product.howToUse}
                  </p>
                </div>
              )}
            </TabsContent>
          )}

          <TabsContent value="shipping" className="mt-6 rounded-2xl border border-cream-dark/60 bg-cream p-6">
            <h3 className="font-serif text-xl text-brown mb-3">Delivery & Payment Policy</h3>
            <div className="space-y-3 text-sm text-stone-700 leading-relaxed">
              <p>
                <strong>Cash on Delivery (COD) Only:</strong> You only pay upon receipt at your doorstep. Inspect your package before handing payment to the courier.
              </p>
              <p>
                <strong>Egypt-Wide Shipping:</strong> Orders are dispatched directly from our Cairo hub and arrive within 2–4 business days. Shipping rates are calculated per governorate at checkout.
              </p>
              <p>
                <strong>Authenticity Guarantee:</strong> Every item sold at {BRAND_NAME} is 100% authentic, sealed, and handled in climate-controlled conditions.
              </p>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="mt-16 border-t border-cream-dark/50 pt-16">
          <div className="mb-8 flex items-center justify-between">
            <h2 className="font-serif text-2xl md:text-3xl text-brown">
              You May Also Like
            </h2>
            <Link
              href="/products"
              className="text-xs font-bold uppercase tracking-wider text-brown hover:text-gold transition-colors flex items-center gap-1"
            >
              <span>View All</span>
              <ArrowRight className="h-3.5 w-3.5" />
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
          className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between border-t border-cream-dark bg-cream p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] md:hidden shadow-luxury"
        >
          <div>
            <span className="font-serif text-xl font-bold text-brown">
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
            className="bg-brown text-cream hover:bg-brown/90 font-medium px-5"
          >
            {isBundle ? "Add Bundle" : "Add to Cart"}
          </Button>
        </motion.div>
      )}
    </div>
  );
}
