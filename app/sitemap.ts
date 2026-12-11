import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import { activeBundleWindowWhere } from "@/lib/products";
import { getPublishedPolicySlugs, type PolicySlug } from "@/lib/policies";
import { languageAlternates } from "@/lib/store-locale";

function localizedEntries(path: string, metadata: { lastModified?: Date; changeFrequency?: "always" | "hourly" | "daily" | "weekly" | "monthly" | "yearly" | "never"; priority?: number } = {}): MetadataRoute.Sitemap {
  const urls = languageAlternates(path);
  return [
    { url: urls["ar-EG"], ...metadata, alternates: { languages: urls } },
    { url: urls.en, ...metadata, alternates: { languages: urls } },
  ];
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  let products: { slug: string; updatedAt: Date }[] = [];
  let brands: { slug: string; updatedAt: Date }[] = [];
  let publishedPolicies: PolicySlug[] = [];

  try {
    const [fetchedProducts, fetchedBrands, fetchedPolicies] = await Promise.all([
      prisma.product.findMany({
        where: { isActive: true, AND: [activeBundleWindowWhere()] },
        select: { slug: true, updatedAt: true },
        orderBy: { updatedAt: "desc" },
      }),
      prisma.brand.findMany({
        where: { isActive: true },
        select: { slug: true, updatedAt: true },
        orderBy: { updatedAt: "desc" },
      }),
      getPublishedPolicySlugs(),
    ]);
    products = fetchedProducts;
    brands = fetchedBrands;
    publishedPolicies = fetchedPolicies;
  } catch (error) {
    console.error("Failed to fetch dynamic records for sitemap:", error);
  }

  const staticRoutes: MetadataRoute.Sitemap = [
    ...localizedEntries("/", { changeFrequency: "daily", priority: 1.0 }),
    ...localizedEntries("/products", { changeFrequency: "daily", priority: 0.9 }),
    ...localizedEntries("/bundles", { changeFrequency: "daily", priority: 0.9 }),
    ...localizedEntries("/brands", { changeFrequency: "weekly", priority: 0.8 }),
    ...localizedEntries("/about", { changeFrequency: "monthly", priority: 0.7 }),
    ...localizedEntries("/order-status", { changeFrequency: "monthly", priority: 0.4 }),
  ];

  const brandRoutes: MetadataRoute.Sitemap = brands.flatMap((brand) => localizedEntries(`/brands/${brand.slug}`, {
    lastModified: brand.updatedAt, changeFrequency: "weekly", priority: 0.8,
  }));

  const productRoutes: MetadataRoute.Sitemap = products.flatMap((product) => localizedEntries(`/products/${product.slug}`, {
    lastModified: product.updatedAt, changeFrequency: "weekly", priority: 0.8,
  }));

  const policyRoutes: MetadataRoute.Sitemap = publishedPolicies.flatMap((slug) => localizedEntries(`/policies/${slug}`, {
    changeFrequency: "monthly", priority: 0.4,
  }));

  return [...staticRoutes, ...policyRoutes, ...brandRoutes, ...productRoutes];
}
