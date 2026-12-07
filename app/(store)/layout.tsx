import { Navbar } from "@/components/store/Navbar";
import { Footer } from "@/components/store/Footer";
import { WhatsAppButton } from "@/components/store/WhatsAppButton";
import { getSiteSettings, getBrands, getCategories } from "@/lib/data";
import { BRAND_NAME } from "@/lib/brand";
import { absoluteUrl } from "@/lib/site-url";
import { serializeJsonLd } from "@/lib/jsonld";

export default async function StoreLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [settings, brands, categories] = await Promise.all([
    getSiteSettings(),
    getBrands(),
    getCategories(),
  ]);

  const organizationJsonLd = {
    "@context": "https://schema.org",
    "@type": "OnlineStore",
    name: settings.storeName || BRAND_NAME,
    url: absoluteUrl("/"),
    logo: settings.logoUrl || absoluteUrl("/potion-logo.png"),
    description: "Luxury perfumes, skincare, haircare, and curated bundles crafted in Egypt. Cash on delivery nationwide.",
    currenciesAccepted: "EGP",
    paymentAccepted: "Cash",
    priceRange: "$$",
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(organizationJsonLd) }}
      />
      <Navbar settings={settings} brands={brands} categories={categories} />
      <main className="min-h-screen pt-[68px] md:pt-[84px]">{children}</main>
      <Footer settings={settings} />
      {settings.showWhatsAppButton && <WhatsAppButton number={settings.whatsapp} />}
    </>
  );
}
