
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/routing";
import { notFound } from "next/navigation";
import { localized } from "@/lib/i18n-content";
import { getBrandBySlug, getBrands } from "@/lib/data";
import { Breadcrumbs } from "@/components/store/Breadcrumbs";
import { ProductGrid } from "@/components/store/ProductGrid";
import { SafeImage } from "@/components/store/SafeImage";
import { absoluteUrl } from "@/lib/site-url";
import { languageAlternates, openGraphLocale } from "@/lib/store-locale";
import {
  Sparkles,
  ShieldCheck,
  ArrowDown,
  Package,
  Gem,
} from "lucide-react";
import type { Metadata } from "next";

export const revalidate = 60;

interface BrandPageProps {
  params: { locale: string; slug: string };
}

export async function generateStaticParams() {
  try {
    const brands = await getBrands();
    return brands.map((b) => ({ slug: b.slug }));
  } catch {
    return [];
  }
}

export async function generateMetadata({
  params,
}: BrandPageProps): Promise<Metadata> {
  const brand = await getBrandBySlug(params.slug);

  if (!brand || !brand.isActive) notFound();

  const tMeta = await getTranslations({ locale: params.locale, namespace: "store.meta" });
  const brandName = localized(brand, "name", params.locale);
  const title = tMeta("brandCollectionTitle", { brand: brandName });

  const description = localized(brand, "description", params.locale).slice(0, 160) ||
    tMeta("brandCollectionDescription", { brand: brandName });

  const canonical = absoluteUrl(params.locale === "ar" ? `/brands/${brand.slug}` : `/en/brands/${brand.slug}`);

  return {
    title,
    description,
    alternates: {
      canonical,
      languages: languageAlternates(`/brands/${brand.slug}`),
    },
    openGraph: {
      locale: openGraphLocale(params.locale),
      title,
      description,
      type: "website",
      url: canonical,
      ...(brand.logoUrl ? { images: [{ url: brand.logoUrl }] } : {}),
    },
  };
}

export default async function BrandDetailPage({
  params,
}: BrandPageProps) {
  setRequestLocale(params.locale);
  const brand = await getBrandBySlug(params.slug);

  if (!brand || !brand.isActive) {
    notFound();
  }

  const isOwnBrand = brand.isOwn;
  const productCount = brand.products.length;
  const tBrands = await getTranslations({ locale: params.locale, namespace: "store.brands" });
  const brandName = localized(brand, "name", params.locale);
  const brandDescription = localized(brand, "description", params.locale);

  return (
    <main className="min-h-screen bg-canvas">

      {/* Breadcrumbs */}
      <div className="mx-auto max-w-container px-4 pt-7 lg:px-8">
        <Breadcrumbs
          items={[
            { label: "Brands", href: "/brands" },
            { label: brand.name },
          ]}
        />
      </div>

      {/* Brand Hero */}
      <section className="mx-auto max-w-container px-4 pb-12 pt-7 lg:px-8 lg:pb-16 lg:pt-10">

        <div className="relative isolate overflow-hidden rounded-[28px] border border-line/70 bg-[#F8F1EE]">
          {brand.coverImageUrl && (
            <div className="relative h-48 w-full overflow-hidden sm:h-64">
              <SafeImage
                src={brand.coverImageUrl}
                alt={brand.name}
                fill
                className="object-cover"
                sizes="(max-width: 1024px) 100vw, 1200px"
              />
            </div>
          )}

          {/* Decorative Background */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -end-32 -top-40 h-[450px] w-[450px] rounded-full border border-primary/[0.07]"
          />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute -end-16 -top-24 h-[320px] w-[320px] rounded-full border border-primary/[0.07]"
          />

          <div
            aria-hidden="true"
            // rtl-allow: decorative background glow 
            className="pointer-events-none absolute -bottom-40 start-1/4 h-[350px] w-[350px] rounded-full bg-primary/[0.035] blur-3xl"
          />

          <div className="relative z-10 grid items-center gap-8 p-6 sm:p-10 lg:grid-cols-[1fr_0.85fr] lg:gap-12 lg:p-14 xl:p-16">

            {/* Brand Information */}
            <div className="order-2 lg:order-1">

              {/* Brand Type */}
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-primary/15 bg-white/70 px-4 py-2 text-[10px] font-bold uppercase tracking-[0.16em] text-primary">

                {isOwnBrand ? (
                  <>
                    <Sparkles className="h-3.5 w-3.5" />
                    Potion House
                  </>
                ) : (
                  <>
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Partner Brand
                  </>
                )}

              </div>

              {/* Brand Name */}
              <h1 className="max-w-2xl break-words font-serif text-5xl font-bold leading-[1.08] tracking-tight text-[#481522] sm:text-6xl lg:text-7xl xl:text-[82px]">
                {brandName}
              </h1>

              {/* Decorative Divider */}
              <div className="my-7 flex items-center gap-3">
                <div className="h-[2px] w-12 rounded-full bg-primary" />
                <Gem className="h-4 w-4 text-primary/60" />
                <div className="h-px w-16 bg-primary/20" />
              </div>

              {/* Dynamic Description */}
              {brandDescription && (
                <p className="max-w-xl text-sm leading-7 text-stone-600 sm:text-base">
                  {brandDescription}
                </p>
              )}

              {/* Shop Collection CTA */}
              <div className="mt-8">
                <Link
                  href="#brand-products"
                  className="inline-flex items-center gap-3 rounded-full bg-primary px-6 py-3.5 text-xs font-bold text-white shadow-sm transition-all duration-300 hover:bg-primary-hover hover:shadow-lg"
                >
                  <span>{tBrands("shopCollection")}</span>
                  <ArrowDown className="h-4 w-4" />
                </Link>
              </div>

            </div>

            {/* Brand Visual */}
            <div className="order-1 flex items-center justify-center lg:order-2">

              <div className="relative flex aspect-square w-full max-w-[390px] items-center justify-center">

                {/* Decorative Rings */}
                <div
                  aria-hidden="true"
                  className="absolute inset-2 rounded-full border border-primary/15"
                />

                <div
                  aria-hidden="true"
                  className="absolute inset-7 rounded-full border border-primary/10"
                />

                <div
                  aria-hidden="true"
                  className="absolute inset-12 rounded-full bg-white/35"
                />

                {/* Brand Logo */}
                <div className="relative z-10 flex h-[65%] w-[65%] items-center justify-center overflow-hidden rounded-full border border-white bg-white p-8 shadow-[0_20px_70px_rgba(74,24,36,0.10)] transition-transform duration-500 hover:scale-105 sm:p-12">

                  {brand.logoUrl ? (
                    <div className="relative h-full w-full">
                      <SafeImage
                        src={brand.logoUrl}
                        alt={brand.name}
                        fill
                        className="object-contain"
                      />
                    </div>
                  ) : (
                    <span className="font-serif text-7xl font-bold text-primary">
                      {brand.name.charAt(0).toUpperCase()}
                    </span>
                  )}

                </div>

                {/* Decorative Accents */}
                <div
                  aria-hidden="true"
                  // rtl-allow: decorative background glow 
                  className="absolute start-[7%] top-[20%] h-3 w-3 rounded-full bg-primary/30"
                />

                <div
                  aria-hidden="true"
                  // rtl-allow: decorative background glow 
                  className="absolute bottom-[18%] start-[12%] h-2 w-2 rounded-full bg-primary/20"
                />

              </div>

            </div>

          </div>
        </div>

      </section>

      {/* Products Collection */}
      <section
        id="brand-products"
        className="mx-auto max-w-container scroll-mt-24 px-4 pb-16 lg:px-8 lg:pb-24"
      >

        {/* Collection Header */}
        <div className="mb-8 flex flex-col gap-4 border-b border-line pb-6 sm:flex-row sm:items-end sm:justify-between">

          <div>
            <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-primary">
              The Collection
            </span>

            <h2 className="mt-2 font-serif text-3xl font-bold tracking-tight text-ink sm:text-4xl lg:text-5xl">
              Shop Products
            </h2>
          </div>

          {/* Product Count */}
          <div className="flex items-center gap-3">

            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-surface text-primary">
              <Package className="h-5 w-5" />
            </div>

            <div>
              <span className="block font-serif text-xl font-bold leading-none text-ink">
                {productCount}
              </span>

              <span className="mt-1 block text-[9px] font-bold uppercase tracking-widest text-muted">
                {productCount === 1 ? "Product" : "Products"}
              </span>
            </div>

          </div>

        </div>

        {/* Products Grid */}
        <ProductGrid products={brand.products} />

      </section>

    </main>
  );
}
