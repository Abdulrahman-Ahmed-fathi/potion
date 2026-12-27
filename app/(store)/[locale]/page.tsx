import { HeroSection } from "@/components/store/HeroSection";
import { TrustStripSection } from "@/components/store/TrustStripSection";
import { ShopByTypeSection } from "@/components/store/ShopByTypeSection";
import { PotionLineSection } from "@/components/store/PotionLineSection";
import { FeaturedBundlesSection } from "@/components/store/FeaturedBundlesSection";
import { PartnerBrandsSection } from "@/components/store/PartnerBrandsSection";
import { BestSellersSection } from "@/components/store/BestSellersSection";
import { FaqSection } from "@/components/store/FaqSection";
import {
  getSiteSettings,
  getFeaturedProducts,
  getBestSellerProducts,
  getPotionProducts,
  getBundles,
  getPartnerBrands,
  getProducts,
} from "@/lib/data";
import { absoluteUrl } from "@/lib/site-url";
import { languageAlternates, openGraphLocale } from "@/lib/store-locale";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { BRAND_NAME } from "@/lib/brand";
import { localized } from "@/lib/i18n-content";

export const revalidate = 120;

export async function generateMetadata({ params }: { params: { locale: string } }): Promise<Metadata> {
  const settings = await getSiteSettings();
  const ar = params.locale === "ar";
  const t = await getTranslations({ locale: params.locale, namespace: "store.meta" });
  const name = localized(settings, "storeName", params.locale) || BRAND_NAME;
  const tagline = (ar ? settings.taglineAr : settings.tagline)?.trim();
  const title = ar ? `${tagline || t("defaultTagline")} | ${name}` : tagline ? `${name} — ${tagline}` : name;
  const description = ar
    ? tagline || "تسوق العطور الأصلية ومنتجات العناية والباقات المختارة من POTION، مع التوصيل إلى جميع أنحاء مصر."
    : tagline || `Shop ${name} online. Handcrafted Egyptian care, original international perfumes, and value bundles delivered across Egypt.`;
  return {
    title: { absolute: title },
    description: description.slice(0, 160),
    alternates: { canonical: absoluteUrl(ar ? "/" : "/en"), languages: languageAlternates("/") },
    openGraph: {
      locale: openGraphLocale(params.locale),
      title,
      description: description.slice(0, 160),
      type: "website",
      url: absoluteUrl(ar ? "/" : "/en"),
      images: settings.heroImageUrl
        ? [{ url: settings.heroImageUrl }]
        : settings.logoUrl
          ? [{ url: settings.logoUrl }]
          : undefined,
    },
  };
}

const DEFAULT_SECTIONS = [
  "hero",
  "trust_strip",
  "shop_by_type",
  "potion_line",
  "featured_bundles",
  "partner_brands",
  "best_sellers",
  "faq",
];

export default async function HomePage({ params }: { params: { locale: string } }) {
  setRequestLocale(params.locale);
  const [settings, featured, bestSellers, potionProducts, allBundles, partnerBrands] =
    await Promise.all([
      getSiteSettings(),
      getFeaturedProducts(10),
      getBestSellerProducts(10),
      getPotionProducts(10),
      getBundles(6),
      getPartnerBrands(5),
    ]);

  // If specific bundles or brands are curated in settings, prioritize them
  let displayBundles = allBundles;
  if (settings.featuredBundleIds) {
    try {
      const ids: string[] =
        typeof settings.featuredBundleIds === "string"
          ? JSON.parse(settings.featuredBundleIds)
          : settings.featuredBundleIds;
      if (Array.isArray(ids) && ids.length > 0) {
        const curated = await getProducts({ ids });
        if (curated.length > 0) displayBundles = curated;
      }
    } catch {
      // keep allBundles
    }
  }

  // Determine section order from settings
  let sectionOrder = DEFAULT_SECTIONS;
  if (settings.homepageSections) {
    try {
      const parsed: string[] =
        typeof settings.homepageSections === "string"
          ? JSON.parse(settings.homepageSections)
          : settings.homepageSections;
      if (Array.isArray(parsed) && parsed.length > 0) {
        sectionOrder = parsed;
      }
    } catch {
      // fallback
    }
  }

  return (
    <div className="flex flex-col min-h-screen">
      {sectionOrder.map((sectionId) => {
        switch (sectionId) {
          case "hero":
            return <HeroSection key="hero" settings={settings} />;
          case "trust":
          case "trust_strip":
            return <TrustStripSection key="trust_strip" settings={settings} />;
          case "shopByType":
          case "shop_by_type":
            return <ShopByTypeSection key="shop_by_type" />;
          case "potionStory":
          case "potion_line":
            return (
              <PotionLineSection
                key="potion_line"
                products={potionProducts}
                title={(params.locale === "ar" ? settings.brandStoryTitleAr : settings.brandStoryTitle)?.trim() || undefined}
                storyText={(params.locale === "ar" ? settings.brandStoryTextAr : settings.brandStoryText)?.trim() || undefined}
              />
            );
          case "featuredBundles":
          case "featured_bundles":
            return <FeaturedBundlesSection key="featured_bundles" bundles={displayBundles} />;
          case "partnerBrands":
          case "partner_brands":
            return <PartnerBrandsSection key="partner_brands" brands={partnerBrands} />;
          case "bestSellers":
          case "best_sellers":
          case "newArrivals":
          case "new_arrivals":
            return (
              <BestSellersSection
                key="best_sellers"
                products={bestSellers}
                newArrivals={featured}
              />
            );
          case "promiseFaq":
          case "faq":
            return <FaqSection key="faq" />;
          default:
            return null;
        }
      })}
    </div>
  );
}
