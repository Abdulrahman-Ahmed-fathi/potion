import { notFound } from "next/navigation";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, setRequestLocale } from "next-intl/server";
import { Navbar } from "@/components/store/Navbar";
import { Footer } from "@/components/store/Footer";
import { WhatsAppButton } from "@/components/store/WhatsAppButton";
import { ToastProvider } from "@/components/providers/ToastProvider";
import { SmoothScrollProvider } from "@/components/providers/SmoothScrollProvider";
import { AppDirectionProvider } from "@/components/providers/DirectionProvider";
import { getSiteSettings, getBrands, getCategories } from "@/lib/data";
import { getPublishedPolicySlugs } from "@/lib/policies";
import { BRAND_NAME } from "@/lib/brand";
import { absoluteUrl } from "@/lib/site-url";
import { localized } from "@/lib/i18n-content";
import { serializeJsonLd } from "@/lib/jsonld";
import { FONT_VARIABLES } from "@/lib/fonts";
import { getDirection, isAppLocale, routing } from "@/i18n/routing";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function StoreLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: { locale: string };
}) {
  const { locale } = params;
  if (!isAppLocale(locale)) {
    notFound();
  }

  setRequestLocale(locale);

  const [messages, settings, brands, categories, publishedPolicySlugs] = await Promise.all([
    getMessages(),
    getSiteSettings(),
    getBrands(),
    getCategories(),
    getPublishedPolicySlugs(),
  ]);

  const organizationJsonLd = {
    "@context": "https://schema.org",
    "@type": "OnlineStore",
    name: localized(settings, "storeName", locale) || BRAND_NAME,
    inLanguage: locale === "ar" ? "ar-EG" : "en",
    url: absoluteUrl("/"),
    logo: settings.logoUrl || absoluteUrl("/potion-logo.png"),
    description: locale === "ar"
      ? "عطور فاخرة ومنتجات عناية وباقات مختارة تُصنع في مصر، مع الدفع عند الاستلام والتوصيل إلى جميع المحافظات."
      : "Luxury perfumes, skincare, haircare, and curated bundles crafted in Egypt. Cash on delivery nationwide.",
    currenciesAccepted: "EGP",
    paymentAccepted: "Cash",
    priceRange: "$$",
  };

  return (
    <html lang={locale} dir={getDirection(locale)} className={FONT_VARIABLES}>
      <body className="font-sans bg-canvas text-ink antialiased">
        <AppDirectionProvider dir={getDirection(locale)}>
        <SmoothScrollProvider>
          <NextIntlClientProvider locale={locale} messages={messages}>
            <script
              type="application/ld+json"
              dangerouslySetInnerHTML={{ __html: serializeJsonLd(organizationJsonLd) }}
            />
            <Navbar settings={settings} brands={brands} categories={categories} />
            <main className="min-h-screen pt-[68px] md:pt-[84px]">{children}</main>
            <Footer settings={settings} publishedPolicySlugs={publishedPolicySlugs} />
            {settings.showWhatsAppButton && <WhatsAppButton number={settings.whatsapp} />}
          </NextIntlClientProvider>
          <ToastProvider dir={getDirection(locale)} />
        </SmoothScrollProvider>
        </AppDirectionProvider>
      </body>
    </html>
  );
}
