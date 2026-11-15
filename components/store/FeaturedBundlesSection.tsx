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
    <section className="bg-blush py-12 md:py-16 lg:py-20">
      <div className="mx-auto max-w-container px-4 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-12">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-primary bg-primary/10 px-3 py-1 rounded-full">
              <Sparkles className="h-3 w-3 text-primary" />
              Special Value Sets
            </span>
            <h2 className="font-sans font-bold text-3xl sm:text-4xl lg:text-5xl text-ink mt-2 tracking-tight">
              Featured Bundles &amp; Gift Sets
            </h2>
          </div>
          <Link
            href="/bundles"
            className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-primary hover:text-primary-hover transition-colors"
          >
            <span>Explore all bundles</span>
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
                className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-line bg-surface p-6 shadow-luxury transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl"
              >
                <div>
                  {/* Top Image + Badges */}
                  <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-blush mb-5">
                    <SafeImage
                      src={bundle.imageUrl}
                      alt={bundle.name}
                      fill
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                      sizes="(max-width: 768px) 100vw, 33vw"
                    />

                    <div className="absolute top-3 left-3 flex flex-col gap-1.5">
                      <span className="rounded-full bg-primary/10 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-primary shadow-sm">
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
                      <p className="text-[10px] uppercase font-bold tracking-widest text-primary">
                        {bundle.brand.name}
                      </p>
                    )}
                    <h3 className="font-sans font-bold text-xl text-ink line-clamp-1 group-hover:text-primary transition-colors">
                      <Link href={`/products/${bundle.slug}`}>{bundle.name}</Link>
                    </h3>
                    <p className="text-xs text-muted line-clamp-2">
                      {bundle.description || "A complete luxury set curated for maximum fragrance performance and value."}
                    </p>
                  </div>

                  {/* Included Component Pills */}
                  {bundle.bundleItems && bundle.bundleItems.length > 0 && (
                    <div className="mt-4 pt-3 border-t border-line space-y-2">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-muted">
                        Included Products ({bundle.bundleItems.length}):
                      </p>
                      <div className="space-y-1.5">
                        {bundle.bundleItems.map((item, idx) => (
                          <div
                            key={idx}
                            className="flex items-center justify-between text-xs py-1 px-2 rounded-lg bg-blush/40"
                          >
                            <span className="flex items-center gap-2 truncate font-medium text-ink/80">
                              <Check className="h-3 w-3 text-primary shrink-0" />
                              <span className="truncate">{item.variant.product.name}</span>
                              {item.variant.size && (
                                <span className="text-[10px] text-muted">({item.variant.size})</span>
                              )}
                            </span>
                            <span className="text-[11px] font-mono text-muted shrink-0">
                              qty: {item.quantity}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Bottom Pricing & Action */}
                <div className="mt-6 pt-4 border-t border-line flex items-center justify-between">
                  <div>
                    <div className="flex items-baseline gap-2">
                      <span className="font-sans font-bold text-2xl text-ink">
                        {formatPrice(bundle.price)}
                      </span>
                      {regularTotal > bundle.price && (
                        <span className="text-xs text-muted line-through">
                          {formatPrice(regularTotal)}
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] text-muted block">Cash on delivery</span>
                  </div>

                  <Link
                    href={`/products/${bundle.slug}`}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white shadow-luxury-sm hover:bg-primary-hover transition-all"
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
