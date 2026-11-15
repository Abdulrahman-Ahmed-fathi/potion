import Link from "next/link";
import { ArrowRight, Store } from "lucide-react";
import type { Brand } from "@prisma/client";
import { SafeImage } from "@/components/store/SafeImage";

interface PartnerBrandsSectionProps {
  brands: Array<Brand & { _count: { products: number } }>;
}

export function PartnerBrandsSection({ brands }: PartnerBrandsSectionProps) {
  const partnerBrands = brands.filter((b) => !b.isOwn);

  if (partnerBrands.length === 0) {
    return (
      <section className="bg-canvas py-12 md:py-16 lg:py-20">
        <div className="mx-auto max-w-container px-4 lg:px-8">
          <div className="rounded-2xl border border-dashed border-line p-8 text-center bg-blush/20">
            <p className="text-xs text-muted">
              Partner brands (e.g. Musal Assaf, Abraq) are managed dynamically through the Admin Brands section.
            </p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="bg-canvas py-12 md:py-16 lg:py-20">
      <div className="mx-auto max-w-container px-4 lg:px-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-10">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-primary bg-primary/10 px-3 py-1 rounded-full">
              OUR BRANDS
              <span className="ml-1 rounded-full bg-primary text-white text-[10px] font-extrabold px-2 py-0.5">
                {partnerBrands.length} AND COUNTING
              </span>
            </span>
            <h2 className="font-sans font-bold text-3xl sm:text-4xl lg:text-5xl text-ink mt-2 tracking-tight">
              Partner Brands
            </h2>
          </div>
          <Link
            href="/brands"
            className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-primary hover:text-primary-hover transition-colors"
          >
            <span>View all</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {/* Grid + CTA */}
        <div className="lg:grid lg:grid-cols-[1fr_280px] gap-6">
          {/* Brand tiles grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {partnerBrands.map((brand) => (
              <Link
                key={brand.id}
                href={`/brands/${brand.slug}`}
                className="group flex flex-col items-center justify-center p-6 rounded-2xl border border-line bg-surface hover:border-primary/40 hover:shadow-md transition-all text-center space-y-2.5"
              >
                <div className="h-14 w-14 rounded-full bg-blush border border-line flex items-center justify-center overflow-hidden">
                  {brand.logoUrl ? (
                    <SafeImage
                      src={brand.logoUrl}
                      alt={brand.name}
                      width={56}
                      height={56}
                      className="object-contain"
                    />
                  ) : (
                    <span className="font-sans font-bold text-xl text-ink">
                      {brand.name.slice(0, 2).toUpperCase()}
                    </span>
                  )}
                </div>
                <div>
                  <h3 className="font-sans font-bold text-base text-ink">
                    {brand.name}
                  </h3>
                  <p className="text-muted text-xs">
                    {brand._count.products} Products
                  </p>
                </div>
              </Link>
            ))}
          </div>

          {/* Right CTA card */}
          <div className="mt-4 lg:mt-0 bg-burgundy text-white rounded-2xl p-8 flex flex-col justify-between min-h-[220px]">
            <div className="space-y-3">
              <Store className="h-8 w-8 text-white/70" />
              <p className="text-lg font-bold leading-snug">
                Discover all our curated partner brands
              </p>
              <p className="text-sm text-white/70">
                Authentic original perfumes from curated international and regional fragrance houses.
              </p>
            </div>
            <div className="mt-6">
              <Link
                href="/brands"
                className="inline-flex items-center gap-2 rounded-full bg-white/20 hover:bg-white/30 border border-white/30 px-5 py-2 text-xs font-bold uppercase tracking-wider text-white transition-colors"
              >
                ALL BRANDS →
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
