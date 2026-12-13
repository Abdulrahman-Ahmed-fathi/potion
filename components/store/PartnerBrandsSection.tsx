
import { Link } from "@/i18n/routing";
import { ArrowRight } from "lucide-react";
import type { Brand } from "@prisma/client";
import { SafeImage } from "@/components/store/SafeImage";
import { useLocale } from "next-intl";
import { localized } from "@/lib/i18n-content";

interface PartnerBrandsSectionProps {
  brands: Array<Brand & { _count: { products: number } }>;
}

export function PartnerBrandsSection({
  brands,
}: PartnerBrandsSectionProps) {
  const locale = useLocale();
  const ar = locale === "ar";
  // Keep the existing dashboard logic.
  const partnerBrands = brands.filter((brand) => !brand.isOwn);

  // Display only the first 4 partner brands.
  const featuredBrands = partnerBrands.slice(0, 4);

  if (partnerBrands.length === 0) {
    return (
      <section className="bg-canvas py-12 md:py-16">
        <div className="mx-auto max-w-container px-4 lg:px-8">
          <div className="rounded-2xl border border-dashed border-line bg-blush/20 p-8 text-center">
            <p className="text-xs text-muted">
              {ar ? "تُدار العلامات التجارية الشريكة من لوحة إدارة العلامات." : "Partner brands are managed dynamically through the Admin Brands section."}
            </p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="relative overflow-hidden bg-canvas py-12 md:py-16 lg:py-20">
      <div className="mx-auto max-w-container px-4 lg:px-8">

        {/* Section Header */}
        <div className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">

          <div>
            <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-primary">
              {ar ? "اكتشف اختياراتنا" : "Discover Our Selection"}
            </span>

            <h2 className="mt-2 font-serif text-3xl font-bold text-ink sm:text-4xl">
              {ar ? "العلامات الشريكة" : "Partner Brands"}
            </h2>

            <p className="mt-2 text-sm text-muted">
              {ar ? "اكتشف مجموعتنا المختارة من العلامات المميزة." : "Explore our exclusive collection of premium brands."}
            </p>
          </div>

          <Link
            href="/brands"
            className="group inline-flex w-fit items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary transition-colors hover:text-primary-hover"
          >
            <span>{ar ? "عرض كل العلامات" : "View All Brands"}</span>

            <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1 rtl:rotate-180" />
          </Link>

        </div>

        {/* Circular Brands Showcase */}
        <div className="grid grid-cols-2 gap-x-5 gap-y-9 sm:grid-cols-4 sm:gap-x-6 sm:gap-y-6 lg:gap-x-10">

          {featuredBrands.map((brand) => (
            <Link
              key={brand.id}
              href={`/brands/${brand.slug}`}
              aria-label={ar ? `تسوق منتجات ${localized(brand, "name", locale)}` : `Explore ${localized(brand, "name", locale)} products`}
              className="group flex flex-col items-center text-center"
            >

              {/* Circular Image + Decorative Ring */}
              <div className="relative aspect-square w-full max-w-[150px] sm:max-w-[175px] lg:max-w-[195px]">

                {/* Image Container */}
                <div className="absolute inset-[12px] overflow-hidden rounded-full border-[5px] border-white bg-white shadow-[0_4px_18px_rgba(0,0,0,0.12)]">

                  {brand.logoUrl ? (
                    <SafeImage
                      src={brand.logoUrl}
                      alt={localized(brand, "name", locale)}
                      width={180}
                      height={180}
                      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-blush/40">
                      <span className="font-serif text-4xl font-bold text-primary">
                        {localized(brand, "name", locale).slice(0, 2).toUpperCase()}
                      </span>
                    </div>
                  )}

                </div>

                {/* Hand-Drawn Burgundy Ring */}
                <svg
                  viewBox="0 0 220 220"
                  className="pointer-events-none absolute inset-0 h-full w-full overflow-visible transition-transform duration-500 group-hover:rotate-[-8deg]"
                  fill="none"
                  aria-hidden="true"
                >
                  {/* White Outline */}
                  <path
                    d="M 176 29 C 203 50, 214 88, 203 124 C 194 156, 173 183, 144 194"
                    stroke="white"
                    strokeWidth="17"
                    strokeLinecap="round"
                  />

                  <path
                    d="M 37 177 C 12 153, 5 116, 17 79 C 29 42, 61 17, 99 13"
                    stroke="white"
                    strokeWidth="17"
                    strokeLinecap="round"
                  />

                  {/* Burgundy Main Ring */}
                  <path
                    d="M 176 29 C 203 50, 214 88, 203 124 C 194 156, 173 183, 144 194"
                    stroke="#86152D"
                    strokeWidth="12"
                    strokeLinecap="round"
                  />

                  <path
                    d="M 37 177 C 12 153, 5 116, 17 79 C 29 42, 61 17, 99 13"
                    stroke="#86152D"
                    strokeWidth="10"
                    strokeLinecap="round"
                  />

                  {/* Secondary Fine Decorative Line */}
                  <path
                    d="M 185 39 C 207 69, 207 111, 188 143"
                    stroke="#86152D"
                    strokeWidth="2"
                    strokeLinecap="round"
                    opacity="0.65"
                  />

                  <path
                    d="M 28 153 C 16 122, 21 84, 43 57"
                    stroke="#86152D"
                    strokeWidth="2"
                    strokeLinecap="round"
                    opacity="0.65"
                  />
                </svg>

              </div>

              {/* Brand Name */}
              <div className="mt-5 w-full px-1 sm:mt-6">

                <h3 className="font-serif text-lg font-bold text-ink transition-colors duration-300 group-hover:text-primary sm:text-xl lg:text-2xl">
                {localized(brand, "name", locale)}
                </h3>

                {/* Product Count */}
                <p className="mt-1.5 text-[10px] text-muted sm:text-xs">
                  {brand._count.products} Products
                </p>

              </div>

            </Link>
          ))}

        </div>

        {/* View All Bottom Link */}
        <div className="mt-10 flex justify-center border-t border-line pt-6">
          <Link
            href="/brands"
            className="group inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-primary transition-colors hover:text-primary-hover"
          >
            {ar ? "اكتشف كل العلامات التجارية" : "Explore All Brands"}

            <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1 rtl:rotate-180" />
          </Link>
        </div>

      </div>
    </section>
  );
}
