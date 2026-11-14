import { HeroSection } from "@/components/store/HeroSection";
import { BestSellersSection } from "@/components/store/BestSellersSection";
import { CategorySection } from "@/components/store/CategorySection";
import { FeaturedProductsSection } from "@/components/store/FeaturedProductsSection";
import { getSiteSettings, getFeaturedProducts, getBestSellerProducts, getCategories } from "@/lib/data";
import { absoluteUrl } from "@/lib/site-url";
import type { Metadata } from "next";
import { BRAND_NAME } from "@/lib/brand";
export const revalidate = 120;
export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings();
  const name = settings.storeName?.trim() || BRAND_NAME;
  const title = settings.tagline ? `${name} — ${settings.tagline}` : name;
  const description =
    settings.tagline ||
    `Shop ${name} online. Bestsellers, new arrivals and more, delivered across Egypt.`;
  return {
    // `absolute`: the home page title is the brand itself, no "| brand" suffix.
    title: { absolute: title },
    description: description.slice(0, 160),
    alternates: { canonical: absoluteUrl("/") },
    openGraph: {
      title,
      description: description.slice(0, 160),
      type: "website",
      url: absoluteUrl("/"),
      images: settings.heroImageUrl
        ? [{ url: settings.heroImageUrl }]
        : settings.logoUrl
          ? [{ url: settings.logoUrl }]
          : undefined,
    },
  };
}

export default async function HomePage() {
  const [settings, featured, bestSellers, categories] = await Promise.all([
    getSiteSettings(),
    getFeaturedProducts(20),
    getBestSellerProducts(8),
    getCategories(),
  ]);

  return (
    <>
      <HeroSection settings={settings} />
      <BestSellersSection products={bestSellers} />
      <CategorySection categories={categories} />
      <FeaturedProductsSection products={featured} />
    </>
  );
}