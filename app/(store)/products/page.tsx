import { Suspense } from "react";
import { ProductGrid } from "@/components/store/ProductGrid";
import { FilterSidebar } from "@/components/store/FilterSidebar";
import { Breadcrumbs } from "@/components/store/Breadcrumbs";
import { getProducts, getCategories, getBrands } from "@/lib/data";
import { absoluteUrl } from "@/lib/site-url";
import type { Metadata } from "next";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Products",
  description:
    "Explore the full collection of POTION perfumes, skincare, haircare, body care, partner brands, and curated bundles.",
  alternates: { canonical: absoluteUrl("/products") },
  openGraph: {
    title: "Products",
    description:
      "Explore the full collection of POTION perfumes, skincare, haircare, body care, partner brands, and curated bundles.",
    type: "website",
    url: absoluteUrl("/products"),
  },
};

interface ProductsPageProps {
  searchParams: {
    type?: string;
    brand?: string;
    category?: string;
    sort?: string;
    q?: string;
    gender?: string;
    minPrice?: string;
    maxPrice?: string;
    inStock?: string;
  };
}

function ProductSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-5 md:grid-cols-3 md:gap-6 xl:grid-cols-4">
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="space-y-4">
          <div className="aspect-[3/4] rounded-2xl bg-cream-dark/60 skeleton animate-pulse" />
          <div className="h-4 w-2/3 rounded bg-cream-dark/60 skeleton animate-pulse" />
          <div className="h-4 w-1/3 rounded bg-cream-dark/60 skeleton animate-pulse" />
        </div>
      ))}
    </div>
  );
}

async function ProductsContent({ searchParams }: ProductsPageProps) {
  const [products, categories, brands] = await Promise.all([
    getProducts({
      type: searchParams.type,
      brand: searchParams.brand,
      category: searchParams.category,
      gender: searchParams.gender,
      search: searchParams.q,
      sort: searchParams.sort,
      minPrice: searchParams.minPrice ? Number(searchParams.minPrice) : undefined,
      maxPrice: searchParams.maxPrice ? Number(searchParams.maxPrice) : undefined,
      inStockOnly: searchParams.inStock === "true",
    }),
    getCategories(),
    getBrands({ activeOnly: true }),
  ]);

  const maxPrice = Math.max(...products.map((p) => p.price), 5000);

  return (
    <div className="flex flex-col gap-8 md:flex-row">
      <FilterSidebar
        categories={categories.map((c) => ({
          id: c.id,
          name: c.name,
          slug: c.slug,
        }))}
        brands={brands.map((b) => ({
          id: b.id,
          name: b.name,
          slug: b.slug,
          isOwn: b.isOwn,
        }))}
        maxPrice={maxPrice}
      />
      <div className="flex-1 min-w-0">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-cream-dark/60 pb-4">
          <div className="text-sm text-stone-600">
            {searchParams.q ? (
              <span>
                Search results for &ldquo;<strong>{searchParams.q}</strong>&rdquo; ({products.length})
              </span>
            ) : (
              <span>
                Showing <strong>{products.length}</strong> {products.length === 1 ? "product" : "products"}
              </span>
            )}
          </div>
        </div>
        <ProductGrid products={products} />
      </div>
    </div>
  );
}

export default function ProductsPage({ searchParams }: ProductsPageProps) {
  return (
    <div className="mx-auto max-w-container px-4 py-8 md:py-12 lg:px-8">
      <div className="mb-6">
        <Breadcrumbs items={[{ label: "Products" }]} />
      </div>
      <div className="mb-8 md:mb-10">
        <h1 className="font-serif text-3xl md:text-4xl lg:text-5xl text-brown tracking-tight">
          All Products
        </h1>
        <p className="mt-2 max-w-2xl text-sm md:text-base text-stone-600">
          Discover our house-formulated care and fragrances, authentic original partner brands, and luxury value bundles.
        </p>
      </div>
      <Suspense fallback={<ProductSkeleton />}>
        <ProductsContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
