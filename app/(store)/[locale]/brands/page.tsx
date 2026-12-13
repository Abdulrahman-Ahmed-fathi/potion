
import { setRequestLocale } from "next-intl/server";
import { localized } from "@/lib/i18n-content";
import { Link } from "@/i18n/routing";
import { getBrands } from "@/lib/data";
import { Breadcrumbs } from "@/components/store/Breadcrumbs";
import { SafeImage } from "@/components/store/SafeImage";
import { BRAND_NAME } from "@/lib/brand";
import { absoluteUrl } from "@/lib/site-url";
import { languageAlternates, openGraphLocale } from "@/lib/store-locale";
import {
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Building2,
  Gem,
  Package,
  MoveUpRight,
} from "lucide-react";
import type { Metadata } from "next";

export const revalidate = 60;

export async function generateMetadata({ params }: { params: { locale: string } }): Promise<Metadata> {
  const ar = params.locale === "ar";
  const title = ar ? "العلامات التجارية" : "Brands";
  const description = ar ? "اكتشف مجموعات POTION وعلامات العطور الأصلية المعتمدة." : `Explore ${BRAND_NAME} house collections and our authorized original partner fragrance houses.`;
  const path = "/brands";
  return {
    title, description,
    alternates: { canonical: absoluteUrl(ar ? path : `/en${path}`), languages: languageAlternates(path) },
    openGraph: { title, description, type: "website", url: absoluteUrl(ar ? path : `/en${path}`), locale: openGraphLocale(params.locale) },
  };
}

export default async function BrandsPage({ params }: { params: { locale: string } }) {
  setRequestLocale(params.locale);
  const ar = params.locale === "ar";
  const brands = await getBrands({ activeOnly: true });

  const ownBrand = brands.find((b) => b.isOwn) || {
    id: "potion",
    name: BRAND_NAME,
    slug: "potion",
    logoUrl: null,
    description:
      "House-crafted luxury fragrances and personal care made in Egypt with world-class natural ingredients.",
    isOwn: true,
    _count: { products: 0 },
  };

  const partnerBrands = brands.filter((b) => !b.isOwn);

  return (
    <main className="min-h-screen bg-canvas">

      {/* Page Container */}
      <div className="mx-auto max-w-container px-4 pb-16 pt-6 md:px-6 md:pb-24 md:pt-8 lg:px-8">

        {/* Breadcrumbs */}
        <div className="mb-8">
          <Breadcrumbs items={[{ label: "Brands" }]} />
        </div>

        {/* ========================================= */}
        {/* PAGE HERO */}
        {/* ========================================= */}

        <header className="relative mb-12 overflow-hidden rounded-[28px] border border-line bg-gradient-to-br from-blush/50 via-canvas to-surface px-6 py-10 sm:px-10 sm:py-14 lg:mb-16 lg:px-14 lg:py-16">

          {/* Decorative Background */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -end-20 -top-32 h-80 w-80 rounded-full bg-primary/[0.06] blur-3xl"
          />

          <div
            aria-hidden="true"
            // rtl-allow: decorative background glow 
            className="pointer-events-none absolute -bottom-40 start-1/3 h-72 w-72 rounded-full bg-blush/60 blur-3xl"
          />

          <div className="relative z-10 flex flex-col justify-between gap-8 lg:flex-row lg:items-end">

            {/* Hero Text */}
            <div className="max-w-3xl">

              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-primary/15 bg-surface/80 px-4 py-2 text-[10px] font-bold uppercase tracking-[0.2em] text-primary">
                <Gem className="h-3.5 w-3.5" />
                {ar ? "دليل علامات POTION" : "The Potion Brand Directory"}
              </div>

              <h1 className="font-serif text-4xl font-bold leading-[1.1] tracking-tight text-ink sm:text-5xl lg:text-7xl">
                {ar ? "اكتشف" : "Discover"}
                <br />
                <span className="text-primary">
                  {ar ? "علامات استثنائية." : "Exceptional Brands."}
                </span>
              </h1>

              <p className="mt-5 max-w-2xl text-sm leading-7 text-muted sm:text-base">
                {ar ? "اكتشف مجموعة POTION المميزة إلى جانب علامات العطور العالمية والإقليمية المختارة بعناية." : "Explore our signature house collection alongside a carefully curated selection of prestigious international and regional fragrance houses."}
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3 text-xs font-medium text-muted">

                <span className="inline-flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-primary" />
                  {ar ? "مجموعات مختارة بعناية" : "Carefully Curated Collections"}
                </span>

                <span className="hidden h-4 w-px bg-line sm:block" />

                <span className="inline-flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-primary" />
                  {ar ? "عالم من الجمال" : "A World of Beauty"}
                </span>

              </div>

            </div>

            {/* Hero Statistics */}
            <div className="relative flex w-full shrink-0 items-center gap-4 rounded-2xl border border-line bg-surface/80 p-5 shadow-sm backdrop-blur-sm sm:w-fit sm:min-w-[220px] sm:p-6">

              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blush text-primary">
                <Building2 className="h-6 w-6" />
              </div>

              <div>
                <span className="block font-serif text-3xl font-bold text-primary">
                  {partnerBrands.length + 1}
                </span>

                <span className="text-[10px] font-bold uppercase tracking-widest text-muted">
                  {ar ? "علامات مميزة" : "Featured Houses"}
                </span>
              </div>

            </div>

          </div>

        </header>


        {/* ========================================= */}
        {/* POTION SIGNATURE HOUSE */}
        {/* ========================================= */}

        <section className="mb-16 lg:mb-20">

          {/* Section Heading */}
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">

            <div>
              <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-primary">
                {ar ? "المجموعة المميزة" : "The Signature Collection"}
              </span>

              <h2 className="mt-2 font-serif text-2xl font-bold text-ink sm:text-3xl">
                {ar ? "علامة POTION" : "Our House Brand"}
              </h2>
            </div>

            <span className="rounded-full border border-line bg-surface px-4 py-2 text-[10px] font-bold uppercase tracking-wider text-muted">
              {ar ? `حصرية لدى ${BRAND_NAME}` : `Exclusive to ${BRAND_NAME}`}
            </span>

          </div>


          {/* Main Signature Card */}
          <div className="group relative isolate overflow-hidden rounded-[28px] bg-burgundy shadow-xl shadow-burgundy/10">

            {/* Background Decorations */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -end-32 -top-32 h-[420px] w-[420px] rounded-full border border-white/[0.08]"
            />

            <div
              aria-hidden="true"
              className="pointer-events-none absolute -end-16 -top-16 h-[290px] w-[290px] rounded-full border border-white/[0.08]"
            />

            <div
              aria-hidden="true"
              // rtl-allow: decorative background glow 
              className="pointer-events-none absolute -bottom-32 start-1/4 h-80 w-80 rounded-full bg-white/[0.04] blur-3xl"
            />

            <div className="relative z-10 grid lg:grid-cols-[1.15fr_0.85fr]">

              {/* Signature Content */}
              <div className="flex flex-col justify-center px-6 py-9 sm:px-10 sm:py-12 lg:px-14 lg:py-14">

                <div className="mb-6 inline-flex w-fit items-center gap-2 rounded-full border border-white/20 bg-white/[0.08] px-4 py-2 text-[10px] font-bold uppercase tracking-[0.17em] text-white/90">
                  <Sparkles className="h-3.5 w-3.5" />
                  {ar ? "مجموعة POTION المميزة" : "Our Signature House Line"}
                </div>

                <h2 className="font-serif text-4xl font-bold leading-tight text-white sm:text-5xl lg:text-6xl">
                  {localized(ownBrand, "name", params.locale)}
                  <span className="mt-1 block text-2xl font-normal italic text-white/60 sm:text-3xl">
                    {ar ? "المجموعة المميزة" : "Signature Collection"}
                  </span>
                </h2>

                <p className="mt-6 max-w-xl text-sm leading-7 text-white/75 sm:text-base">
                  {localized(ownBrand, "description", params.locale) ||
                    (ar ? "عطور مصنوعة بحرفية، وسيروم فعال للعناية بالبشرة، وتركيبات مغذية للشعر والجسم، صُممت وعُبئت بخبرة مصرية." : "Handcrafted perfumes, active skincare serums, and nourishing hair & body formulations, designed and bottled with Egyptian craftsmanship.")}
                </p>

                {/* Features */}
                <div className="mt-7 flex flex-wrap gap-3">

                  <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.07] px-3.5 py-2 text-[10px] font-medium text-white/90">
                    <ShieldCheck className="h-4 w-4 text-white/80" />
                    {ar ? "مجموعة POTION" : "In-House Collection"}
                  </span>

                  <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.07] px-3.5 py-2 text-[10px] font-medium text-white/90">
                    <Package className="h-4 w-4 text-white/80" />
                    {ownBrand._count.products} {ar ? "منتج" : "Products"}
                  </span>

                </div>

                {/* CTA */}
                <div className="mt-9">

                  <Link
                    href={`/brands/${ownBrand.slug}`}
                    className="group/button inline-flex items-center gap-4 rounded-full bg-white px-6 py-3.5 text-xs font-bold text-burgundy transition-all duration-300 hover:bg-blush hover:shadow-lg"
                  >
                    <span>{ar ? `اكتشف ${localized(ownBrand, "name", params.locale)}` : `Explore ${localized(ownBrand, "name", params.locale)}`}</span>

                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-burgundy/10 transition-all duration-300 group-hover/button:bg-burgundy group-hover/button:text-white">
                      <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover/button:translate-x-0.5 rtl:rotate-180" />
                    </span>
                  </Link>

                </div>

              </div>


              {/* Signature Visual */}
              <div className="relative flex min-h-[260px] items-center justify-center overflow-hidden px-6 pb-10 sm:px-12 lg:min-h-[440px] lg:px-10 lg:py-12">

                {/* Visual Background */}
                <div
                  aria-hidden="true"
                  className="absolute h-[280px] w-[280px] rounded-full border border-white/10 sm:h-[340px] sm:w-[340px]"
                />

                <div
                  aria-hidden="true"
                  className="absolute h-[220px] w-[220px] rounded-full border border-white/10 sm:h-[280px] sm:w-[280px]"
                />

                {/* Logo Frame */}
                <div className="relative z-10 flex h-52 w-52 items-center justify-center rounded-[28px] border border-white/20 bg-white/[0.95] p-8 shadow-2xl shadow-black/20 transition-transform duration-500 group-hover:scale-105 sm:h-64 sm:w-64 sm:rounded-[36px] sm:p-10">

                  {ownBrand.logoUrl ? (
                    <div className="relative h-full w-full">
                      <SafeImage
                        src={ownBrand.logoUrl}
                        alt={localized(ownBrand, "name", params.locale)}
                        fill
                        className="object-contain"
                      />
                    </div>
                  ) : (
                    <div className="text-center">
                      <span className="font-serif text-4xl font-bold tracking-wide text-primary sm:text-5xl">
                        {BRAND_NAME}
                      </span>

                      <span className="mt-3 block text-[9px] font-bold uppercase tracking-[0.3em] text-muted">
                        {ar ? "مشغل POTION" : "Signature Atelier"}
                      </span>
                    </div>
                  )}

                </div>

                {/* Floating Product Count */}
                <div className="absolute bottom-5 end-5 z-20 rounded-xl border border-white/15 bg-black/15 px-4 py-3 text-white backdrop-blur-md sm:bottom-10 sm:end-10">

                  <span className="block font-serif text-xl font-bold">
                    {ownBrand._count.products}
                  </span>

                  <span className="text-[9px] font-bold uppercase tracking-widest text-white/65">
                    {ar ? "منتجات متاحة" : "Available Products"}
                  </span>

                </div>

              </div>

            </div>

          </div>

        </section>


        
{/* ========================================= */}
{/* EDITORIAL PARTNER BRANDS DIRECTORY */}
{/* ========================================= */}

<section id="partner-brands">

  {/* Section Header */}
  <div className="mb-9 flex flex-col gap-5 border-b border-line pb-7 sm:flex-row sm:items-end sm:justify-between">

    <div>
      <span className="text-[10px] font-bold uppercase tracking-[0.25em] text-primary">
        {ar ? "علامات نختارها بعناية" : "The Brands We Curate"}
      </span>

      <h2 className="mt-3 font-serif text-3xl font-bold tracking-tight text-ink sm:text-4xl lg:text-5xl">
        {ar ? "تعرّف على شركائنا" : "Meet Our Partners"}
      </h2>

      <p className="mt-3 max-w-xl text-sm leading-7 text-muted">
        {ar ? "مجموعة مختارة بعناية من علامات العطور والجمال، لكل منها هويتها الخاصة." : "A carefully curated collection of exceptional fragrance and beauty houses, each bringing its own distinctive identity."}
      </p>
    </div>

    <div className="flex items-center gap-3">
      <span className="font-serif text-4xl font-bold text-primary">
        {partnerBrands.length.toString().padStart(2, "0")}
      </span>

      <span className="text-[10px] font-bold uppercase leading-relaxed tracking-widest text-muted">
        {ar ? <>علامات<br />شريكة مختارة</> : <>Curated<br />Partner Houses</>}
      </span>
    </div>

  </div>


  {/* Partner Brands Editorial Grid */}
  {partnerBrands.length === 0 ? (

    <div className="rounded-3xl border border-dashed border-line bg-surface px-6 py-16 text-center">
      <Building2 className="mx-auto h-10 w-10 text-primary/50" />

      <h3 className="mt-5 font-serif text-2xl font-bold text-ink">
        {ar ? "قريبًا: علاماتنا الشريكة" : "Partner Houses Coming Soon"}
      </h3>

      <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted">
        {ar ? "نعمل حاليًا على إضافة شركاء جدد في العطور والجمال." : "We are currently onboarding new fragrance and beauty partners."}
      </p>
    </div>

  ) : (

    <div className="grid grid-cols-1 gap-4 xl:grid-cols-2 xl:gap-5">

      {partnerBrands.map((brand) => (

        <Link
          key={brand.id}
          href={`/brands/${brand.slug}`}
          aria-label={`Explore ${localized(brand, "name", params.locale)} products`}
          className="group relative isolate grid min-h-[190px] grid-cols-[112px_minmax(0,1fr)] overflow-hidden rounded-[22px] border border-line bg-surface transition-all duration-500 hover:-translate-y-1 hover:border-primary/30 hover:shadow-xl hover:shadow-primary/[0.06] sm:min-h-[220px] sm:grid-cols-[155px_minmax(0,1fr)] sm:rounded-[26px]"
        >

          {/* LEFT: BRAND VISUAL PANEL */}
          <div className="relative flex items-center justify-center overflow-hidden bg-gradient-to-br from-[#F6EAE8] via-[#F9F3F0] to-[#EEDDD9] p-3 sm:p-5">


            {/* Brand Logo Frame */}
            <div className="relative z-10 flex h-[86px] w-[86px] items-center justify-center rounded-2xl border border-white bg-white/90 p-3 shadow-[0_8px_30px_rgba(90,30,40,0.08)] transition-all duration-500 group-hover:scale-105 group-hover:shadow-lg sm:h-[112px] sm:w-[112px] sm:rounded-[22px] sm:p-5">

              {brand.logoUrl ? (
                <div className="relative h-full w-full">
                  <SafeImage
                    src={brand.logoUrl}
                    alt={localized(brand, "name", params.locale)}
                    fill
                    className="object-contain"
                  />
                </div>
              ) : (
                <span className="font-serif text-4xl font-bold text-primary">
                  {brand.name.charAt(0).toUpperCase()}
                </span>
              )}

            </div>

            {/* Small Decorative Accent */}
            <div
              aria-hidden="true"
              className="absolute bottom-4 end-4 h-2 w-2 rounded-full bg-primary/40"
            />

          </div>


          {/* RIGHT: BRAND INFORMATION */}
          <div className="relative flex min-w-0 flex-col justify-between p-4 sm:p-6">

            {/* Top Information */}
            <div>

              <div className="flex flex-wrap items-center justify-between gap-2">

                
              <span className="text-[8px] font-bold uppercase tracking-[0.18em] text-primary sm:text-[9px]">
                 {brand._count.products} {ar ? "منتج" : "Products"}
                </span>
               

              </div>

              {/* Brand Name */}
              <h3 className="mt-4 line-clamp-1 font-serif text-xl font-bold leading-tight text-ink transition-colors duration-300 group-hover:text-primary sm:mt-5 sm:text-2xl lg:text-[28px]">
                {localized(brand, "name", params.locale)}
              </h3>

              {/* Brand Description */}
              <p className="mt-2 line-clamp-2 text-[11px] leading-5 text-muted sm:text-xs sm:leading-6">
                {localized(brand, "description", params.locale) ||
                  (ar ? "اكتشف المجموعة المميزة والابتكارات الخاصة بهذه العلامة المختارة بعناية." : "Discover the distinctive collection and signature creations of this carefully selected brand.")}
              </p>

            </div>


            {/* Bottom Action */}
            <div className="mt-5 flex items-center justify-between border-t border-line/80 pt-3 sm:mt-6 sm:pt-4">

              <span className="text-[9px] font-bold uppercase tracking-[0.12em] text-primary sm:text-[10px]">
                {ar ? "اكتشف المجموعة" : "Explore Collection"}
              </span>

              <span className="flex h-8 w-8 items-center justify-center rounded-full border border-line bg-canvas text-primary transition-all duration-300 group-hover:border-primary group-hover:bg-primary group-hover:text-white sm:h-9 sm:w-9">

                <MoveUpRight className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />

              </span>

            </div>

          </div>

        </Link>

      ))}

    </div>

  )}

</section>


        {/* ========================================= */}
        {/* BOTTOM CTA */}
        {/* ========================================= */}

        <section className="mt-16 overflow-hidden rounded-[24px] border border-line bg-blush/30 px-6 py-9 text-center sm:mt-20 sm:px-12 sm:py-12">

          <span className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-primary">
            <Sparkles className="h-4 w-4" />
            {ar ? "تجربة POTION" : "The Potion Experience"}
          </span>

          <h2 className="mt-4 font-serif text-2xl font-bold text-ink sm:text-3xl">
            {ar ? "مجموعتك المفضلة التالية بانتظارك." : "Your Next Favorite Collection Awaits."}
          </h2>

          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-muted">
            {ar ? "اكتشف العطور ومنتجات الجمال الأساسية من العلامات التي اخترناها لتكون جزءًا من تجربة POTION." : "Discover fragrances and beauty essentials from the brands selected to be part of the Potion experience."}
          </p>

          <Link
            href="/products"
            className="mt-7 inline-flex items-center gap-3 rounded-full bg-primary px-7 py-3.5 text-xs font-bold uppercase tracking-wider text-white shadow-sm transition-all duration-300 hover:bg-primary-hover hover:shadow-lg"
          >
            <span>{ar ? "اكتشف المنتجات" : "Explore Products"}</span>
            <ArrowRight className="h-4 w-4 rtl:rotate-180" />
          </Link>

        </section>

      </div>

    </main>
  );
}
