import { Suspense } from "react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getSiteSettings } from "@/lib/data";
import { parseJsonArray } from "@/lib/utils";
import { absoluteUrl } from "@/lib/site-url";
import { localized } from "@/lib/i18n-content";
import { languageAlternates, openGraphLocale } from "@/lib/store-locale";
import { AboutContent } from "./AboutContent";
import type { Metadata } from "next";

export async function generateMetadata({ params }: { params: { locale: string } }): Promise<Metadata> {
  const settings = await getSiteSettings();
  const ar = params.locale === "ar";
  const t = await getTranslations({ locale: params.locale, namespace: "store.meta" });
  const title = t("aboutTitle");
  const description = ar
    ? settings.aboutTextAr?.trim().slice(0, 160) || `تعرف على ${localized(settings, "storeName", "ar") || "POTION"} وقصة العلامة التجارية.`
    : settings.aboutText ? settings.aboutText.slice(0, 160) : `Learn about ${settings.storeName} and the story behind the brand.`;
  return {
    title,
    description,
    alternates: { canonical: absoluteUrl(ar ? "/about" : "/en/about"), languages: languageAlternates("/about") },
    openGraph: {
      locale: openGraphLocale(params.locale),
      title,
      description,
      type: "website",
      url: absoluteUrl(ar ? "/about" : "/en/about"),
      images: settings.aboutHeroImageUrl || settings.heroImageUrl
        ? [{ url: settings.aboutHeroImageUrl || settings.heroImageUrl }]
        : undefined,
    },
  };
}

export default async function AboutPage({ params }: { params: { locale: string } }) {
  setRequestLocale(params.locale);
  const settings = await getSiteSettings();
  const locale = params.locale;

  return (
    <Suspense fallback={null}>
      <AboutContent
        aboutText={localized(settings, "aboutText", locale)}
        storeName={localized(settings, "storeName", locale)}
        heroImageUrl={settings.aboutHeroImageUrl || settings.heroImageUrl || null}
        galleryImages={parseJsonArray(settings.aboutGalleryImages)}
        showGallerySection={settings.showAboutGallerySection}
        instagramUrl={settings.instagram}
        phone={settings.phone}
        email={settings.email}
        address={localized(settings, "address", locale)}
        facebookUrl={settings.facebook}
        whatsapp={settings.whatsapp}
        showMapSection={settings.showMapSection}
        mapLocations={parseJsonArray(settings.mapLocations) as unknown as { id: string; name: string; address: string; lat: number; lng: number; }[]}
      />
    </Suspense>
  );
}
