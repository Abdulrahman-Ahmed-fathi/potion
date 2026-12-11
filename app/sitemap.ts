import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import { activeBundleWindowWhere } from "@/lib/products";
import { getPublishedPolicySlugs, type PolicySlug } from "@/lib/policies";
import { absoluteUrl } from "@/lib/site-url";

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
    { url: absoluteUrl("/"), changeFrequency: "daily", priority: 1.0 },
    { url: absoluteUrl("/products"), changeFrequency: "daily", priority: 0.9 },
    { url: absoluteUrl("/bundles"), changeFrequency: "daily", priority: 0.9 },
    { url: absoluteUrl("/brands"), changeFrequency: "weekly", priority: 0.8 },
    { url: absoluteUrl("/about"), changeFrequency: "monthly", priority: 0.7 },
    { url: absoluteUrl("/order-status"), changeFrequency: "monthly", priority: 0.4 },
  ];

  const brandRoutes: MetadataRoute.Sitemap = brands.map((brand) => ({
    url: absoluteUrl(`/brands/${brand.slug}`),
    lastModified: brand.updatedAt,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  const productRoutes: MetadataRoute.Sitemap = products.map((product) => ({
    url: absoluteUrl(`/products/${product.slug}`),
    lastModified: product.updatedAt,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  const policyRoutes: MetadataRoute.Sitemap = publishedPolicies.map((slug) => ({
    url: absoluteUrl(`/policies/${slug}`),
    changeFrequency: "monthly",
    priority: 0.4,
    alternates: {
      languages: {
        ar: absoluteUrl(`/policies/${slug}`),
        en: absoluteUrl(`/en/policies/${slug}`),
      },
    },
  }));

  return [...staticRoutes, ...policyRoutes, ...brandRoutes, ...productRoutes];
}
