import Link from "next/link";
import { ArrowRight, ShieldCheck } from "lucide-react";
import type { Brand } from "@prisma/client";

interface PartnerBrandsSectionProps {
  brands: Array<Brand & { _count: { products: number } }>;
}

export function PartnerBrandsSection({ brands }: PartnerBrandsSectionProps) {
  // If there are no partner brands yet, don't break layout
  const partnerBrands = brands.filter((b) => !b.isOwn);

  return (
    <section className="bg-white py-16 lg:py-24 border-b border-cream-dark">
      <div className="mx-auto max-w-container px-4 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-10">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-gold bg-gold/15 px-3 py-1 rounded-full">
              <ShieldCheck className="h-3.5 w-3.5 text-gold" />
              100% Genuine Partner Houses
            </span>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-black mt-2 tracking-tight">
              Original Partner Brands
            </h2>
            <p className="text-xs sm:text-sm text-black/60 mt-1 max-w-xl">
              Authentic original perfumes from curated international and regional fragrance houses. Sourced officially and delivered with guaranteed authenticity.
            </p>
          </div>
          <Link
            href="/brands"
            className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brown hover:text-brown-light transition-colors"
          >
            <span>All Brands Directory</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {partnerBrands.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-cream-dark p-8 text-center bg-cream/20">
            <p className="text-xs text-black/50">
              Partner brands (e.g. Musal Assaf, Abraq) are managed dynamically through the Admin Brands section.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {partnerBrands.map((brand) => (
              <Link
                key={brand.id}
                href={`/brands/${brand.slug}`}
                className="group flex flex-col items-center justify-center p-6 rounded-2xl border border-cream-dark bg-cream/20 hover:bg-white hover:shadow-luxury-sm hover:border-gold/50 transition-all text-center space-y-2.5"
              >
                <div className="h-14 w-14 rounded-full bg-white shadow-xs border border-cream-dark flex items-center justify-center font-display text-xl font-bold text-brown group-hover:scale-105 group-hover:text-gold transition-all">
                  {brand.name.slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <h3 className="font-display text-base font-bold text-black group-hover:text-brown transition-colors">
                    {brand.name}
                  </h3>
                  <p className="text-[11px] text-black/50">
                    {brand._count.products} Products
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
