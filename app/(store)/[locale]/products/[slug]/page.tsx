import { setRequestLocale } from "next-intl/server";
import { localized } from "@/lib/i18n-content";
import { notFound } from "next/navigation";
import { ProductDetailClient } from "./ProductDetailClient";
import { getDefaultVariant, getProductDisplayPrice } from "@/lib/products";
import { isBundleWithinWindow } from "@/lib/bundle";
import { Link } from "@/i18n/routing";
import {
  getProductBySlug,
  getProducts,
  getSiteSettings,
  getBundlesContainingProduct,
} from "@/lib/data";
import { absoluteUrl } from "@/lib/site-url";
import { BRAND_NAME } from "@/lib/brand";
import { serializeJsonLd } from "@/lib/jsonld";
import type { Metadata } from "next";

export const revalidate = 60;

interface Props {
  params: { locale: string; slug: string };
}

export async function generateStaticParams() {
  try {
    const products = await getProducts();
    return products.map((product) => ({ slug: product.slug }));
  } catch (error) {
    console.error("Failed to generate static params for products:", error);
    return [];
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = await getProductBySlug(params.slug);
  if (!product) return { title: "Product Not Found" };
  const description =
    product.description.slice(0, 160) ||
    `Shop ${product.name} online with cash on delivery across Egypt from ${BRAND_NAME}.`;
  const title = product.name;
  const canonical = absoluteUrl(`/products/${product.slug}`);

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      title: product.name,
      description,
      type: "website",
      url: canonical,
      images: [{ url: product.imageUrl }],
    },
  };
}

export default async function ProductDetailPage({ params }: Props) {
  setRequestLocale(params.locale);
  const [product, settings] = await Promise.all([
    getProductBySlug(params.slug),
    getSiteSettings(),
  ]);
  if (!product || !product.isActive) notFound();

  if (product.type === "BUNDLE" && !isBundleWithinWindow(product)) {
    return (
      <div className="container mx-auto max-w-2xl px-4 py-20 text-center space-y-4">
        <span className="inline-block rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
          Unavailable
        </span>
        <h1 className="font-serif text-3xl font-bold text-ink">{localized(product, "name", params.locale)}</h1>
        <p className="text-sm text-muted">
          This bundle is currently unavailable.
        </p>
        <div className="pt-2">
          <Link
            href="/bundles"
            className="inline-flex items-center justify-center rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
          >
            Browse Available Bundles
          </Link>
        </div>
      </div>
    );
  }

  const [related, bundlesContaining] = await Promise.all([
    product.categoryId
      ? (
          await getProducts({ category: product.category?.slug })
        ).filter((p) => p.id !== product.id).slice(0, 4)
      : [],
    product.type !== "BUNDLE"
      ? getBundlesContainingProduct(product.id)
      : Promise.resolve([]),
  ]);

  const defaultVariant = getDefaultVariant(product);
  const { price } = getProductDisplayPrice(product);
  const isBundle = product.type === "BUNDLE";
  const stock = isBundle ? (product.bundleStock ?? 0) : (defaultVariant?.stock ?? product.stock);
  const productUrl = absoluteUrl(`/products/${product.slug}`);
  const imageUrl = product.imageUrl.startsWith("http")
    ? product.imageUrl
    : absoluteUrl(product.imageUrl);

  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": isBundle ? "ProductModel" : "Product",
    name: product.name,
    description: product.description,
    image: imageUrl,
    url: productUrl,
    sku: product.slug,
    ...(product.category?.name ? { category: product.category.name } : {}),
    brand: {
      "@type": "Brand",
      name: product.brand?.name || settings.storeName || BRAND_NAME,
    },
    offers: {
      "@type": "Offer",
      url: productUrl,
      priceCurrency: "EGP",
      price: price.toFixed(2),
      availability:
        stock > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
      seller: {
        "@type": "Organization",
        name: BRAND_NAME,
      },
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(productJsonLd) }}
      />
      <ProductDetailClient
        product={product}
        related={related}
        bundlesContaining={bundlesContaining}
      />
    </>
  );
}
