
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/routing";
import { getBundles } from "@/lib/data";
import { Breadcrumbs } from "@/components/store/Breadcrumbs";
import { SafeImage } from "@/components/store/SafeImage";
import { formatPrice } from "@/lib/utils";
import { localized } from "@/lib/i18n-content";
import { absoluteUrl } from "@/lib/site-url";
import { languageAlternates, openGraphLocale } from "@/lib/store-locale";
import {
  Sparkles,
  Tag,
  ShieldCheck,
  Check,
  Package,
} from "lucide-react";
import { DirectionalArrow } from "@/components/ui/DirectionalArrow";
import type { Metadata } from "next";

export const revalidate = 60;

export async function generateMetadata({ params }: { params: { locale: string } }): Promise<Metadata> {
  const ar = params.locale === "ar";
  const t = await getTranslations({ locale: params.locale, namespace: "store.bundlesPage" });
  const title = t("metaTitle");
  const description = t("metaDescription");
  const path = "/bundles";
  return { title, description, alternates: { canonical: absoluteUrl(ar ? path : `/en${path}`), languages: languageAlternates(path) }, openGraph: { title, description, type: "website", url: absoluteUrl(ar ? path : `/en${path}`), locale: openGraphLocale(params.locale) } };
}

export default async function BundlesPage({ params }: { params: { locale: string } }) {
  setRequestLocale(params.locale);
  const ar = params.locale === "ar";
  const t = await getTranslations({ locale: params.locale, namespace: "store.bundlesPage" });
  const bundles = await getBundles(50);

  return (
    <main className="min-h-screen bg-canvas">
      <div className="mx-auto max-w-container px-4 py-7 md:py-10 lg:px-8">

        {/* Breadcrumbs */}
        <div className="mb-6">
          <Breadcrumbs items={[{ label: "Bundles" }]} />
        </div>

        {/* ================================================== */}
        {/* HERO SECTION */}
        {/* ================================================== */}
        
        <section className="relative mb-14 overflow-hidden rounded-[28px] bg-burgundy text-white shadow-luxury">
          {/* Decorative Background */}
          <div className="pointer-events-none absolute -end-24 -top-32 h-96 w-96 rounded-full border border-white/10" />
          <div className="pointer-events-none absolute -end-12 -top-20 h-72 w-72 rounded-full border border-white/10" />
          {/* rtl-allow: decorative background glow */}
          <div className="pointer-events-none absolute -bottom-32 start-[35%] h-72 w-72 rounded-full bg-primary/20 blur-3xl" />

          <div className="relative grid grid-cols-1 items-center gap-10 p-7 sm:p-10 lg:grid-cols-12 lg:gap-8 lg:p-14">

            {/* Hero Content */}
            <div className="lg:col-span-7">

              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2">
                <Sparkles className="h-3.5 w-3.5 text-blush" />
                <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-blush">
                  {t("eyebrow")}
                </span>
              </div>

              <h1 className="max-w-2xl font-serif text-4xl font-semibold leading-[1.15] tracking-tight text-white sm:text-5xl lg:text-6xl">
                {t("heroTitleStart")}
                <br />
                <span className="font-normal italic text-blush">
                  {t("heroTitleHighlight")}
                </span>
              </h1>

              <p className="mt-5 max-w-xl text-sm leading-7 text-white/75 sm:text-base">
                {t("heroSubtitle")}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">

                <a
                  href="#available-bundles"
                  className="group inline-flex items-center gap-3 rounded-full bg-white px-6 py-3.5 text-xs font-bold uppercase tracking-wider text-burgundy transition-all duration-300 hover:bg-blush"
                >
                  {t("exploreBundles")}

                  <DirectionalArrow variant="next" hoverShift="group" className="h-4 w-4" />
                </a>

                <span className="text-xs text-white/55">
                  {t("curatedExclusively")}
                </span>

              </div>
            </div>

            {/* Hero Highlights */}
            <div className="lg:col-span-5">
              <div className="relative overflow-hidden rounded-2xl border border-white/15 bg-white/[0.07] p-6 backdrop-blur-sm sm:p-8">

                <div className="mb-6 flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-blush">
                    {t("bundleExperience")}
                  </span>

                  <Package className="h-5 w-5 text-blush" />
                </div>

                <div className="space-y-6">

                  <div className="flex items-start gap-4">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10">
                      <Tag className="h-4 w-4 text-blush" />
                    </div>

                    <div>
                      <h3 className="text-sm font-semibold text-white">
                        {t("pillar1Title")}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-white/60">
                        {t("pillar1Desc")}
                      </p>
                    </div>
                  </div>

                  <div className="h-px bg-white/10" />

                  <div className="flex items-start gap-4">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10">
                      <ShieldCheck className="h-4 w-4 text-blush" />
                    </div>

                    <div>
                      <h3 className="text-sm font-semibold text-white">
                        {t("pillar2Title")}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-white/60">
                        {t("pillar2Desc")}
                      </p>
                    </div>
                  </div>

                  <div className="h-px bg-white/10" />

                  <div className="flex items-start gap-4">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10">
                      <Check className="h-4 w-4 text-blush" />
                    </div>

                    <div>
                      <h3 className="text-sm font-semibold text-white">
                        {t("pillar3Title")}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-white/60">
                        {t("pillar3Desc")}
                      </p>
                    </div>
                  </div>

                </div>

                <div className="pointer-events-none absolute -bottom-20 -end-16 h-48 w-48 rounded-full bg-blush/10 blur-3xl" />
              </div>
            </div>

          </div>
        </section>

        {/* ================================================== */}
        {/* BUNDLES CONTENT */}
        {/* ================================================== */}
        <section id="available-bundles" className="scroll-mt-8">

          {/* Section Header */}
          <div className="mb-8 flex flex-col gap-4 border-b border-line/70 pb-5 sm:flex-row sm:items-end sm:justify-between">

            <div>
              <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-primary">
                {t("curatedForYou")}
              </span>

              <h2 className="mt-2 font-serif text-3xl font-semibold text-ink sm:text-4xl">
                {t("availableBundles")}
              </h2>

              <p className="mt-2 text-sm text-muted">
                {t("availableSubtitle")}
              </p>
            </div>

            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-line bg-surface px-4 py-2">
              <span className="h-1.5 w-1.5 rounded-full bg-primary" />

              <span className="text-xs font-semibold text-ink">
                {t("setsCount", { count: bundles.length })}
              </span>

              <span className="text-xs text-muted">
                {t("availableLabel")}
              </span>
            </div>

          </div>

          {/* Empty State */}
          {bundles.length === 0 ? (
            <div className="overflow-hidden rounded-3xl border border-dashed border-line bg-surface px-6 py-16 text-center sm:py-20">

              <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-blush/40">
                <Tag className="h-8 w-8 text-primary" />
              </div>

              <span className="mt-6 block text-[10px] font-bold uppercase tracking-[0.2em] text-primary">
                {t("comingSoonEyebrow")}
              </span>

              <h3 className="mt-2 font-serif text-2xl font-semibold text-ink sm:text-3xl">
                {t("comingSoonTitle")}
              </h3>

              <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-muted">
                {t("comingSoonDesc")}
              </p>

              <div className="mt-7">
                <Link
                  href="/products"
                  className="group inline-flex items-center gap-3 rounded-full bg-burgundy px-6 py-3.5 text-xs font-bold uppercase tracking-wider text-white transition-all hover:bg-primary"
                >
                  {t("browseAllProducts")}

                  <DirectionalArrow variant="next" hoverShift="group" className="h-4 w-4" />
                </Link>
              </div>

            </div>
          ) : (

            /* Bundles Grid */
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3 xl:gap-7">

              {bundles.map((bundle) => {
                const pricing = bundle.bundlePricing;
                const savingsAmount = pricing?.savingsAmount || 0;
                const savingsPercent = pricing?.savingsPercent || 0;
                const regularTotal =
                  pricing?.regularTotal || bundle.comparePrice || bundle.price;

                return (
                  <article
                    key={bundle.id}
                    className="group flex flex-col overflow-hidden rounded-3xl border border-line/70 bg-surface shadow-sm transition-all duration-500 hover:-translate-y-1 hover:border-primary/30 hover:shadow-luxury-sm"
                  >

                    {/* ============================== */}
                    {/* Bundle Image */}
                    {/* ============================== */}
                    <div className="relative m-3 mb-0 aspect-[4/3] overflow-hidden rounded-2xl bg-blush/40">

                      <SafeImage
                        src={bundle.imageUrl}
                        alt={localized(bundle, "name", params.locale)}
                        fill
                        className="object-cover transition-transform duration-700 group-hover:scale-105"
                        sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw"
                      />

                      {/* Image Overlay */}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-black/5" />

                      {/* Badges */}
                      <div className="absolute start-4 top-4 flex flex-wrap items-center gap-2">

                        <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-burgundy shadow-sm">
                          <Sparkles className="h-3 w-3" />
                          {t("bundleBadge")}
                        </span>

                        {savingsAmount > 0 && (
                          <span className="rounded-full bg-burgundy px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-white shadow-sm">
                            {t("savePrefix")} {formatPrice(savingsAmount)} · {savingsPercent}%
                          </span>
                        )}

                      </div>

                      {/* Product Count Indicator */}
                      {bundle.bundleItems && bundle.bundleItems.length > 0 && (
                        <div className="absolute bottom-4 end-4 rounded-full border border-white/30 bg-black/35 px-3 py-1.5 text-[10px] font-semibold text-white backdrop-blur-md">
                          {t("includedCount", { count: bundle.bundleItems.length })}
                        </div>
                      )}

                    </div>

                    {/* ============================== */}
                    {/* Bundle Information */}
                    {/* ============================== */}
                    <div className="flex flex-1 flex-col p-5 sm:p-6">

                      {/* Brand */}
                      {bundle.brand && (
                        <div className="mb-2 flex items-center gap-2">
                          <span className="h-px w-5 bg-primary" />

                          <p className="text-[10px] font-bold uppercase tracking-[0.17em] text-primary">
                            {localized(bundle.brand, "name", params.locale)}
                          </p>
                        </div>
                      )}

                      {/* Name */}
                      <h3 className="font-serif text-xl font-semibold leading-snug text-ink transition-colors duration-300 group-hover:text-primary sm:text-2xl">
                        <Link href={`/products/${bundle.slug}`}>
                          {localized(bundle, "name", params.locale)}
                        </Link>
                      </h3>

                      {/* Description */}
                      <p className="mt-2 text-xs leading-6 text-muted line-clamp-2">
                        {localized(bundle, "description", params.locale) || (ar
                          ? "مجموعة فاخرة متكاملة مختارة بعناية لتمنحك قيمة أفضل وتناسقًا مميزًا."
                          : "A complete luxury set curated for maximum value and complementary notes.")}
                      </p>

                      {/* Included Products */}
                      {bundle.bundleItems && bundle.bundleItems.length > 0 && (
                        <div className="mt-5 border-t border-line/70 pt-4">

                          <div className="mb-3 flex items-center justify-between">
                            <h4 className="text-[10px] font-bold uppercase tracking-[0.15em] text-ink">
                              {t("insideSet")}
                            </h4>

                            <span className="text-[10px] font-medium text-muted">
                              {t("itemsCount", { count: bundle.bundleItems.length })}
                            </span>
                          </div>

                          <div className="space-y-2">

                            {bundle.bundleItems.map((item, idx) => {
                              const compEffectivePrice = pricing?.lines.find(
                                (l) => l.variantId === item.variant.id
                              )?.effectiveUnitPrice ?? pricing?.lines[idx]?.effectiveUnitPrice;

                              return (
                                <div
                                  key={idx}
                                  className="flex items-center justify-between gap-3 rounded-xl border border-line/50 bg-canvas/70 px-3 py-2.5 transition-colors hover:bg-blush/20"
                                >

                                  <div className="flex min-w-0 items-center gap-2.5">

                                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blush/60 text-primary">
                                      <Check className="h-3 w-3" />
                                    </span>

                                    <span className="min-w-0 truncate text-xs font-medium text-ink/80">
                                      {item.quantity > 1 ? `${item.quantity}x ` : ""}
                                      {localized(item.variant.product, "name", params.locale)} ({item.variant.size})
                                    </span>

                                  </div>

                                  {compEffectivePrice != null && (
                                    <span className="shrink-0 text-[11px] font-medium tabular-nums text-muted">
                                      {formatPrice(compEffectivePrice)}
                                    </span>
                                  )}

                                </div>
                              );
                            })}

                          </div>
                        </div>
                      )}

                      {/* ============================== */}
                      {/* Pricing & Action */}
                      {/* ============================== */}
                      <div className="mt-auto pt-6">

                        <div className="mb-4 border-t border-line/70" />

                        <div className="flex items-end justify-between gap-3">

                          {/* Price */}
                          <div className="min-w-0">

                            <span className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
                              {t("bundlePrice")}
                            </span>

                            <div className="flex flex-wrap items-baseline gap-2">

                              <span className="font-serif text-2xl font-bold text-burgundy sm:text-3xl">
                                {formatPrice(bundle.price)}
                              </span>

                              {regularTotal > bundle.price && (
                                <span className="text-xs text-muted line-through">
                                  {formatPrice(regularTotal)}
                                </span>
                              )}

                            </div>

                            <span className="mt-1 block text-[10px] text-muted">
                              {t("cod")}
                            </span>

                          </div>

                          {/* CTA */}
                          <Link
                            href={`/products/${bundle.slug}`}
                            aria-label={t("viewBundleAria", { name: localized(bundle, "name", params.locale) })}
                            className="group/btn inline-flex shrink-0 items-center gap-2 rounded-full bg-burgundy px-4 py-3 text-[10px] font-bold uppercase tracking-wider text-white transition-all duration-300 hover:bg-primary hover:shadow-md sm:px-5"
                          >
                            {t("viewBundle")}

                            <DirectionalArrow variant="next" hoverShift="group-btn" className="h-3.5 w-3.5" />
                          </Link>

                        </div>

                      </div>

                    </div>
                  </article>
                );
              })}

            </div>
          )}

        </section>

        {/* ================================================== */}
        {/* BOTTOM BRAND MESSAGE */}
        {/* ================================================== */}
        {bundles.length > 0 && (
          <div className="mt-14 flex flex-col items-center justify-center border-t border-line/70 py-9 text-center">

            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-blush/50">
              <Sparkles className="h-4 w-4 text-primary" />
            </div>

            <p className="font-serif text-lg font-semibold text-ink">
              Thoughtfully curated. Beautifully valued.
            </p>

            <p className="mt-1 text-xs text-muted">
              Discover more from the POTION collection.
            </p>

            <Link
              href="/products"
              className="group mt-4 inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.16em] text-primary transition-colors hover:text-primary-hover"
            >
              {t("exploreFullCatalog")}

              <DirectionalArrow variant="next" hoverShift="group" className="h-3.5 w-3.5" />
            </Link>

          </div>
        )}

      </div>
    </main>
  );
}
