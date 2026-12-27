"use client";

import { ProductCard } from "./ProductCard";
import type { ProductWithCategory } from "@/lib/products";
import { useLocale, useTranslations } from "next-intl";
import { storeCopy } from "@/lib/store-copy";

interface ProductGridProps {
  products: ProductWithCategory[];
}

export function ProductGrid({ products }: ProductGridProps) {
  const locale = useLocale();
  const t = useTranslations("store.catalog");
  if (products.length === 0) {
    return (
      <div className="py-20 text-center">
        <h3 className="font-body text-2xl">{storeCopy(locale, "noProducts")}</h3>
        <p className="mt-2 text-black/60">
          {t("tryAdjusting")}{" "}
          <a href="/products" className="text-primary underline">
            {t("resetFilters")}
          </a>
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-5 md:grid-cols-3 md:gap-6 xl:grid-cols-4">
      {products.map((product, i) => (
        <ProductCard key={product.id} product={product} index={i} />
      ))}
    </div>
  );
}
