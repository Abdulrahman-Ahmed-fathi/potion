import { notFound } from "next/navigation";
import { getBrandBySlug, getBrands } from "@/lib/data";
import { Breadcrumbs } from "@/components/store/Breadcrumbs";
import { ProductGrid } from "@/components/store/ProductGrid";
import { SafeImage } from "@/components/store/SafeImage";
import { absoluteUrl } from "@/lib/site-url";
import { Sparkles, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";

export const revalidate = 60;

interface BrandPageProps {
  params: { slug: string };
}

export async function generateStaticParams() {
  try {
    const brands = await getBrands();
    return brands.map((b) => ({ slug: b.slug }));
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }: BrandPageProps): Promise<Metadata> {
  const brand = await getBrandBySlug(params.slug);
  if (!brand) return { title: "Brand Not Found" };

  const title = `${brand.name} Collection`;
  const description =
    brand.description ||
    `Shop the full collection of original ${brand.name} products with cash on delivery across Egypt.`;
  const canonical = absoluteUrl(`/brands/${brand.slug}`);

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      title,
      description,
      type: "website",
      url: canonical,
      ...(brand.logoUrl ? { images: [{ url: brand.logoUrl }] } : {}),
    },
  };
}

export default async function BrandDetailPage({ params }: BrandPageProps) {
  const brand = await getBrandBySlug(params.slug);
  if (!brand || !brand.isActive) notFound();

  return (
    <div className="mx-auto max-w-container px-4 py-8 md:py-12 lg:px-8">
      <div className="mb-6">
        <Breadcrumbs
          items={[
            { label: "Brands", href: "/brands" },
            { label: brand.name },
          ]}
        />
      </div>

      {/* Brand Header Banner */}
      <div className="mb-12 rounded-3xl border border-cream-dark/80 bg-gradient-to-br from-cream via-cream to-cream-dark/40 p-6 sm:p-10 shadow-luxury-sm">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
          <div className="relative h-20 w-20 sm:h-24 sm:w-24 shrink-0 rounded-2xl border border-cream-dark bg-white p-3 shadow-inner">
            {brand.logoUrl ? (
              <SafeImage
                src={brand.logoUrl}
                alt={brand.name}
                fill
                className="object-contain"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center font-serif text-3xl font-bold text-brown">
                {brand.name.charAt(0)}
              </div>
            )}
          </div>

          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-2 mb-2">
              {brand.isOwn ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-brown text-cream px-3 py-0.5 text-xs font-medium">
                  <Sparkles className="h-3 w-3 text-gold" /> POTION House Line
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-cream-dark text-stone-700 px-3 py-0.5 text-xs font-medium">
                  <ShieldCheck className="h-3 w-3 text-brown" /> Original Partner Brand
                </span>
              )}
              <span className="text-xs text-stone-500">
                • {brand.products.length} {brand.products.length === 1 ? "Product" : "Products"}
              </span>
            </div>

            <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl text-brown tracking-tight">
              {brand.name}
            </h1>

            {brand.description && (
              <p className="mt-3 max-w-3xl text-sm sm:text-base text-stone-600 leading-relaxed">
                {brand.description}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Products Grid */}
      <div>
        <div className="mb-6 flex items-center justify-between border-b border-cream-dark/60 pb-3">
          <h2 className="font-serif text-xl sm:text-2xl text-brown">
            Products by {brand.name}
          </h2>
          <span className="text-xs font-medium text-stone-500">
            {brand.products.length} {brand.products.length === 1 ? "Result" : "Results"}
          </span>
        </div>

        <ProductGrid products={brand.products} />
      </div>
    </div>
  );
}
