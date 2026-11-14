import Link from "next/link";
import { Sparkles, ArrowRight, Check } from "lucide-react";
import { formatPrice } from "@/lib/utils";
import { SafeImage } from "@/components/store/SafeImage";
import type { ProductWithCategory } from "@/lib/products";

interface FeaturedBundlesSectionProps {
  bundles: ProductWithCategory[];
}

export function FeaturedBundlesSection({ bundles }: FeaturedBundlesSectionProps) {
  if (!bundles || bundles.length === 0) return null;

  return (
    <section className="bg-cream py-16 lg:py-24 border-b border-cream-dark">
      <div className="mx-auto max-w-container px-4 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-12">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-gold bg-gold/15 px-3 py-1 rounded-full">
              <Sparkles className="h-3 w-3 text-gold" />
              Special Value Sets
            </span>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-black mt-2 tracking-tight">
              Featured Bundles & Gift Sets
            </h2>
            <p className="text-xs sm:text-sm text-black/60 mt-1 max-w-xl">
              Curated combinations of authentic perfumes and body elixirs where every product inside costs less than buying it alone.
            </p>
          </div>
          <Link
            href="/bundles"
            className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brown hover:text-brown-light transition-colors"
          >
            <span>Explore All Bundles</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
          {bundles.slice(0, 3).map((bundle) => {
            const pricing = bundle.bundlePricing;
            const savingsAmount = pricing?.savingsAmount || 0;
            const savingsPercent = pricing?.savingsPercent || 0;
            const regularTotal = pricing?.regularTotal || bundle.comparePrice || bundle.price;

            return (
              <div
                key={bundle.id}
                className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-cream-dark bg-white p-6 shadow-luxury transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl"
              >
                <div>
                  {/* Top Image + Badges */}
                  <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-cream-dark mb-5">
                    <SafeImage
                      src={bundle.imageUrl}
                      alt={bundle.name}
                      fill
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                      sizes="(max-width: 768px) 100vw, 33vw"
                    />

                    <div className="absolute top-3 left-3 flex flex-col gap-1.5">
                      <span className="rounded-full bg-gold px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-brown shadow-sm">
                        Bundle Deal
                      </span>
                      {savingsAmount > 0 && (
                        <span className="rounded-full bg-green-700 px-2.5 py-1 text-[10px] font-bold text-white shadow-sm">
                          Save {formatPrice(savingsAmount)} ({savingsPercent}%)
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Title & Brand */}
                  <div className="space-y-1">
                    {bundle.brand && (
                      <p className="text-[10px] uppercase font-bold tracking-widest text-gold">
                        {bundle.brand.name}
                      </p>
                    )}
                    <h3 className="font-display text-xl font-bold text-black line-clamp-1 group-hover:text-brown transition-colors">
                      <Link href={`/products/${bundle.slug}`}>{bundle.name}</Link>
                    </h3>
                    <p className="text-xs text-black/60 line-clamp-2">
                      {bundle.description || "A complete luxury set curated for maximum fragrance performance and value."}
                    </p>
                  </div>

                  {/* Included Component Thumbnails / Pills */}
                  {bundle.bundleItems && bundle.bundleItems.length > 0 && (
                    <div className="mt-4 pt-3 border-t border-cream-dark/60 space-y-2">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-black/50">
                        Included Products ({bundle.bundleItems.length}):
                      </p>
                      <div className="space-y-1.5">
                        {bundle.bundleItems.map((item, idx) => (
                          <div
                            key={idx}
                            className="flex items-center justify-between text-xs py-1 px-2 rounded-lg bg-cream/40"
                          >
                            <span className="flex items-center gap-2 truncate font-medium text-black/80">
                              <Check className="h-3 w-3 text-gold shrink-0" />
                              <span className="truncate">{item.variant.product.name}</span>
                              {item.variant.size && (
                                <span className="text-[10px] text-black/40">({item.variant.size})</span>
                              )}
                            </span>
                            <span className="text-[11px] font-mono text-black/50 shrink-0">
                              qty: {item.quantity}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Bottom Pricing & Action */}
                <div className="mt-6 pt-4 border-t border-cream-dark flex items-center justify-between">
                  <div>
                    <div className="flex items-baseline gap-2">
                      <span className="font-display text-2xl font-bold text-brown">
                        {formatPrice(bundle.price)}
                      </span>
                      {regularTotal > bundle.price && (
                        <span className="text-xs text-black/40 line-through">
                          {formatPrice(regularTotal)}
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] text-black/50 block">Cash on delivery</span>
                  </div>

                  <Link
                    href={`/products/${bundle.slug}`}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-brown px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white shadow-luxury-sm hover:bg-brown-light transition-all"
                  >
                    <span>View Bundle</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
