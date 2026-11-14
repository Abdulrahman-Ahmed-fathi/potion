import Link from "next/link";
import { getBundles } from "@/lib/data";
import { Breadcrumbs } from "@/components/store/Breadcrumbs";
import { SafeImage } from "@/components/store/SafeImage";
import { formatPrice } from "@/lib/utils";
import { absoluteUrl } from "@/lib/site-url";
import { Sparkles, Tag, ShieldCheck, Check } from "lucide-react";
import type { Metadata } from "next";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Bundles & Value Sets",
  description:
    "Curated luxury sets where every item costs less than buying it alone. Discover POTION house bundles and partner gift sets.",
  alternates: { canonical: absoluteUrl("/bundles") },
  openGraph: {
    title: "Bundles & Value Sets",
    description:
      "Curated luxury sets where every item costs less than buying it alone. Discover POTION house bundles and partner gift sets.",
    type: "website",
    url: absoluteUrl("/bundles"),
  },
};

export default async function BundlesPage() {
  const bundles = await getBundles(50);

  return (
    <div className="mx-auto max-w-container px-4 py-8 md:py-12 lg:px-8">
      <div className="mb-6">
        <Breadcrumbs items={[{ label: "Bundles" }]} />
      </div>

      {/* Educational Banner */}
      <div className="mb-12 overflow-hidden rounded-3xl border border-gold/30 bg-gradient-to-br from-cream via-cream to-cream-dark/60 p-6 sm:p-10 md:p-12 shadow-luxury-sm">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-gold/20 px-3.5 py-1 text-xs font-semibold text-brown mb-3">
            <Sparkles className="h-3.5 w-3.5 text-gold" />
            <span>Guaranteed Value Sets</span>
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl text-brown tracking-tight">
            Curated Bundles & Sets
          </h1>
          <p className="mt-3 text-sm sm:text-base text-stone-700 leading-relaxed">
            Every product inside a POTION bundle costs less than buying it individually. Our transparent bundle pricing scales each component&apos;s price proportionally, giving you authentic luxury for less.
          </p>

          <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3 pt-6 border-t border-cream-dark/80 text-xs font-medium text-stone-700">
            <div className="flex items-center gap-2">
              <Tag className="h-4 w-4 text-gold shrink-0" />
              <span>Proportional Component Savings</span>
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-gold shrink-0" />
              <span>Cash on Delivery Only</span>
            </div>
            <div className="flex items-center gap-2">
              <Check className="h-4 w-4 text-gold shrink-0" />
              <span>Real-Time Bottleneck Stock</span>
            </div>
          </div>
        </div>
      </div>

      {/* Bundles Content */}
      <div>
        <div className="mb-6 flex items-center justify-between border-b border-cream-dark/60 pb-3">
          <h2 className="font-serif text-xl sm:text-2xl text-brown">
            Available Bundles
          </h2>
          <span className="text-xs font-medium text-stone-500">
            {bundles.length} {bundles.length === 1 ? "Set" : "Sets"} Available
          </span>
        </div>

        {bundles.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-cream-dark p-12 text-center">
            <Tag className="mx-auto h-10 w-10 text-stone-400 mb-3" />
            <h3 className="font-serif text-xl text-brown">No Active Bundles</h3>
            <p className="mt-1 text-sm text-stone-500 max-w-md mx-auto">
              Our perfumers and curators are preparing new luxury sets. Check back shortly or explore our individual products.
            </p>
            <div className="mt-6">
              <Link
                href="/products"
                className="inline-flex rounded-xl bg-brown px-5 py-2.5 text-xs font-medium text-cream hover:bg-brown/90 transition-colors"
              >
                Browse All Products
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
            {bundles.map((bundle) => {
              const pricing = bundle.bundlePricing;
              const savingsAmount = pricing?.savingsAmount || 0;
              const savingsPercent = pricing?.savingsPercent || 0;
              const regularTotal = pricing?.regularTotal || bundle.comparePrice || bundle.price;

              return (
                <div
                  key={bundle.id}
                  className="flex flex-col justify-between overflow-hidden rounded-2xl border border-cream-dark/80 bg-cream/50 p-6 shadow-sm hover:shadow-luxury-sm hover:border-brown/40 transition-all duration-300"
                >
                  <div>
                    {/* Image & Badges */}
                    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-cream-dark/60 mb-5">
                      <SafeImage
                        src={bundle.imageUrl}
                        alt={bundle.name}
                        fill
                        className="object-cover"
                        sizes="(max-width: 768px) 100vw, 33vw"
                      />
                      <div className="absolute top-3 left-3 flex flex-col gap-1.5">
                        <span className="rounded-full bg-gold px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-brown shadow-sm">
                          Bundle
                        </span>
                        {savingsAmount > 0 && (
                          <span className="rounded-full bg-stone-900 px-2.5 py-1 text-[10px] font-semibold text-cream shadow-sm">
                            Save {formatPrice(savingsAmount)} ({savingsPercent}%)
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Info */}
                    {bundle.brand && (
                      <p className="text-[11px] font-semibold uppercase tracking-widest text-brown mb-1">
                        {bundle.brand.name}
                      </p>
                    )}
                    <h3 className="font-serif text-xl text-brown hover:text-gold transition-colors">
                      <Link href={`/products/${bundle.slug}`}>{bundle.name}</Link>
                    </h3>
                    <p className="mt-2 text-xs text-stone-600 line-clamp-2 leading-relaxed">
                      {bundle.description || "A complete luxury set curated for maximum value and complementary notes."}
                    </p>

                    {/* Included Components */}
                    {bundle.bundleItems && bundle.bundleItems.length > 0 && (
                      <div className="mt-5 pt-4 border-t border-cream-dark/60 space-y-2">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
                          Included Products ({bundle.bundleItems.length}):
                        </p>
                        <div className="space-y-1.5">
                          {bundle.bundleItems.map((item, idx) => {
                            const compEffectivePrice = pricing?.lines.find(
                              (l) => l.variantId === item.variant.id
                            )?.effectiveUnitPrice ?? pricing?.lines[idx]?.effectiveUnitPrice;
                            return (
                              <div
                                key={idx}
                                className="flex items-center justify-between text-xs py-1 px-2.5 rounded-lg bg-cream border border-cream-dark/40"
                              >
                                <span className="font-medium text-stone-700 truncate max-w-[65%]">
                                  {item.quantity > 1 ? `${item.quantity}x ` : ""}
                                  {item.variant.product.name} ({item.variant.size})
                                </span>
                                {compEffectivePrice != null && (
                                  <span className="text-[11px] text-stone-500 font-mono">
                                    {formatPrice(compEffectivePrice)}
                                  </span>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Pricing and Action */}
                  <div className="mt-6 pt-4 border-t border-cream-dark/60 flex items-center justify-between">
                    <div>
                      <div className="flex items-baseline gap-2">
                        <span className="font-serif text-2xl font-bold text-brown">
                          {formatPrice(bundle.price)}
                        </span>
                        {regularTotal > bundle.price && (
                          <span className="text-xs text-stone-400 line-through">
                            {formatPrice(regularTotal)}
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-stone-500 block">
                        Cash on delivery
                      </span>
                    </div>

                    <Link
                      href={`/products/${bundle.slug}`}
                      className="rounded-xl bg-brown px-4 py-2.5 text-xs font-semibold text-cream hover:bg-brown/90 transition-colors shadow-sm"
                    >
                      View Bundle
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
