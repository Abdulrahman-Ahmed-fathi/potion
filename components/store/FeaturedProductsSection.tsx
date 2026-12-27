"use client";

import { useState } from "react";
import { Link } from "@/i18n/routing";
import { motion, AnimatePresence } from "framer-motion";
import { DirectionalArrow } from "@/components/ui/DirectionalArrow";
import { ProductGrid } from "@/components/store/ProductGrid";
import { Button } from "@/components/ui/button";
import type { ProductWithCategory } from "@/lib/products";
import { useLocale, useTranslations } from "next-intl";
import { storeCopy } from "@/lib/store-copy";

const PER_PAGE = 4;

interface FeaturedProductsSectionProps {
  products: ProductWithCategory[];
}

export function FeaturedProductsSection({ products }: FeaturedProductsSectionProps) {
  const locale = useLocale();
  const tBest = useTranslations("store.bestSellers");
  const [page, setPage] = useState(0);
  const totalPages = Math.max(1, Math.ceil(products.length / PER_PAGE));
  const start = page * PER_PAGE;
  const visible = products.slice(start, start + PER_PAGE);

  if (products.length === 0) return null;

  return (
    <section className="section-padding bg-blush/40 overflow-hidden">
      <div className="mx-auto max-w-container px-4 lg:px-8">
        <div className="mb-14 flex flex-col items-center justify-between gap-6 md:flex-row md:items-end">
          <div className="text-center md:text-start">
            <p className="text-xs uppercase tracking-[0.3em] text-primary/70">{storeCopy(locale, "featured")}</p>
            <h2 className="mt-3 font-sans text-3xl text-primary md:text-5xl">{storeCopy(locale, "finestSelections")}</h2>
          </div>
          <Button variant="outline" asChild className="shrink-0">
            <Link href="/products">{storeCopy(locale, "viewAllProducts")}</Link>
          </Button>
        </div>

        <div className="relative">
          <AnimatePresence mode="wait">
            <motion.div
              key={page}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.3 }}
            >
              <ProductGrid products={visible} />
            </motion.div>
          </AnimatePresence>

          {totalPages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-4">
              <Button
                type="button"
                variant="outline"
                size="icon"
                disabled={page === 0}
                onClick={() => setPage((p) => p - 1)}
                aria-label={tBest("previous")}
              >
                <DirectionalArrow variant="chevron-prev" className="h-5 w-5" />
              </Button>
              <div className="flex">
                {Array.from({ length: totalPages }).map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setPage(i)}
                    className="flex h-10 w-10 items-center justify-center"
                    aria-label={`Page ${i + 1}`}
                  >
                    <span
                      className={`block h-2 w-2 rounded-full transition-colors ${
                        i === page ? "bg-primary" : "bg-blush"
                      }`}
                    />
                  </button>
                ))}
              </div>
              <Button
                type="button"
                variant="outline"
                size="icon"
                disabled={page >= totalPages - 1}
                onClick={() => setPage((p) => p + 1)}
                aria-label={tBest("next")}
              >
                <DirectionalArrow variant="chevron-next" className="h-5 w-5" />
              </Button>
            </div>
          )}
        </div>

        <div className="mt-12 text-center md:hidden ">
          <Button asChild>
            <Link href="/products">{storeCopy(locale, "viewAllProducts")}</Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
