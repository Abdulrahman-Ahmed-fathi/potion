import Link from "next/link";
import { getBrands } from "@/lib/data";
import { Breadcrumbs } from "@/components/store/Breadcrumbs";
import { SafeImage } from "@/components/store/SafeImage";
import { BRAND_NAME } from "@/lib/brand";
import { absoluteUrl } from "@/lib/site-url";
import { Sparkles, ArrowRight, ShieldCheck, Building2 } from "lucide-react";
import type { Metadata } from "next";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Brands",
  description: `Explore ${BRAND_NAME} house collections and our authorized original partner fragrance houses.`,
  alternates: { canonical: absoluteUrl("/brands") },
  openGraph: {
    title: "Brands",
    description: `Explore ${BRAND_NAME} house collections and our authorized original partner fragrance houses.`,
    type: "website",
    url: absoluteUrl("/brands"),
  },
};

export default async function BrandsPage() {
  const brands = await getBrands({ activeOnly: true });

  const ownBrand = brands.find((b) => b.isOwn) || {
    id: "potion",
    name: BRAND_NAME,
    slug: "potion",
    logoUrl: null,
    description: "House-crafted luxury fragrances and personal care made in Egypt with world-class natural ingredients.",
    isOwn: true,
    _count: { products: 0 },
  };

  const partnerBrands = brands.filter((b) => !b.isOwn);

  return (
    <div className="mx-auto max-w-container px-4 py-8 md:py-12 lg:px-8">
      <div className="mb-6">
        <Breadcrumbs items={[{ label: "Brands" }]} />
      </div>

      <div className="mb-10 text-center max-w-2xl mx-auto">
        <span className="text-xs font-semibold uppercase tracking-[0.25em] text-brown">
          Curated Catalog
        </span>
        <h1 className="mt-2 font-serif text-3xl md:text-5xl text-brown tracking-tight">
          Our Brand Directory
        </h1>
        <p className="mt-3 text-stone-600 text-sm md:text-base leading-relaxed">
          From our in-house perfumery and body care formulations to prestigious partner fragrance houses, each brand meets our strict standard for authenticity and longevity.
        </p>
      </div>

      {/* House Brand Feature */}
      <section className="mb-14">
        <div className="relative overflow-hidden rounded-3xl border border-brown/20 bg-gradient-to-br from-cream via-cream to-cream-dark/50 p-6 sm:p-10 md:p-12 shadow-luxury-sm">
          <div className="flex flex-col md:flex-row items-center justify-between gap-8">
            <div className="max-w-xl">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-brown/10 px-3 py-1 text-xs font-medium text-brown mb-4">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Our Signature House Line</span>
              </div>
              <h2 className="font-serif text-3xl md:text-4xl text-brown">
                {ownBrand.name}
              </h2>
              <p className="mt-3 text-stone-700 text-sm md:text-base leading-relaxed">
                {ownBrand.description ||
                  "Handcrafted perfumes, active skincare serums, and nourishing hair & body formulations, designed and bottled with Egyptian craftsmanship."}
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-4 text-xs font-medium text-stone-600">
                <span className="flex items-center gap-1">
                  <ShieldCheck className="h-4 w-4 text-gold" /> 100% In-House Formulas
                </span>
                <span>•</span>
                <span>{ownBrand._count.products} Products Available</span>
              </div>
              <div className="mt-6">
                <Link
                  href={`/brands/${ownBrand.slug}`}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-brown px-6 py-3 text-sm font-medium text-cream hover:bg-brown/90 transition-all shadow-sm"
                >
                  Explore {ownBrand.name} <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            <div className="relative h-44 w-44 sm:h-56 sm:w-56 shrink-0 rounded-2xl bg-cream border border-cream-dark p-6 flex items-center justify-center shadow-inner">
              {ownBrand.logoUrl ? (
                <div className="relative h-full w-full">
                  <SafeImage
                    src={ownBrand.logoUrl}
                    alt={ownBrand.name}
                    fill
                    className="object-contain"
                  />
                </div>
              ) : (
                <div className="text-center">
                  <span className="font-serif text-3xl sm:text-4xl font-bold tracking-widest text-brown">
                    {BRAND_NAME}
                  </span>
                  <span className="block mt-1 text-[10px] tracking-widest uppercase text-stone-500">
                    Atelier
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Partner Brands Grid */}
      <section>
        <div className="mb-6 flex items-center justify-between border-b border-cream-dark/60 pb-4">
          <div>
            <h2 className="font-serif text-2xl md:text-3xl text-brown">
              Original Partner Brands
            </h2>
            <p className="text-xs md:text-sm text-stone-600 mt-1">
              Guaranteed genuine original fragrances from recognized regional perfume artisans.
            </p>
          </div>
          <span className="text-xs font-medium text-stone-500">
            {partnerBrands.length} {partnerBrands.length === 1 ? "Brand" : "Brands"}
          </span>
        </div>

        {partnerBrands.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-cream-dark p-12 text-center">
            <Building2 className="mx-auto h-10 w-10 text-stone-400 mb-3" />
            <h3 className="font-serif text-lg text-brown">Partner Houses Coming Soon</h3>
            <p className="mt-1 text-sm text-stone-500 max-w-md mx-auto">
              We are currently onboarding authorized original fragrance partners including Musal Assaf and Abraq.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {partnerBrands.map((brand) => (
              <Link
                key={brand.id}
                href={`/brands/${brand.slug}`}
                className="group flex flex-col justify-between rounded-2xl border border-cream-dark/80 bg-cream/60 p-6 transition-all hover:border-brown/40 hover:bg-cream hover:shadow-luxury-sm"
              >
                <div>
                  <div className="mb-4 flex items-center justify-between">
                    <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-cream-dark bg-white p-2">
                      {brand.logoUrl ? (
                        <SafeImage
                          src={brand.logoUrl}
                          alt={brand.name}
                          fill
                          className="object-contain"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center font-serif text-lg font-bold text-brown">
                          {brand.name.charAt(0)}
                        </div>
                      )}
                    </div>
                    <span className="rounded-full bg-cream-dark/80 px-2.5 py-1 text-xs font-medium text-stone-700">
                      {brand._count.products} {brand._count.products === 1 ? "item" : "items"}
                    </span>
                  </div>

                  <h3 className="font-serif text-xl text-brown group-hover:text-gold transition-colors">
                    {brand.name}
                  </h3>
                  <p className="mt-2 line-clamp-3 text-xs md:text-sm text-stone-600 leading-relaxed">
                    {brand.description || "Original luxury fragrances curated for modern refinement."}
                  </p>
                </div>

                <div className="mt-6 flex items-center gap-1 text-xs font-medium text-brown">
                  <span>View Products</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
