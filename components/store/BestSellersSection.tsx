"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ProductCard } from "./ProductCard";
import type { ProductWithCategory } from "@/lib/products";

interface BestSellersSectionProps {
  products: ProductWithCategory[];
  newArrivals?: ProductWithCategory[];
}

export function BestSellersSection({
  products,
  newArrivals = [],
}: BestSellersSectionProps) {
  const [activeTab, setActiveTab] = useState<"bestsellers" | "new">("bestsellers");

  const displayedList = activeTab === "bestsellers" ? products : newArrivals.length > 0 ? newArrivals : products;

  if (products.length === 0 && newArrivals.length === 0) return null;

  return (
    <section className="bg-white py-16 lg:py-24 border-b border-cream-dark">
      <div className="mx-auto max-w-container px-4 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-10">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-gold">
              Curated Picks
            </span>
            <div className="flex items-center gap-4 mt-2">
              <button
                type="button"
                onClick={() => setActiveTab("bestsellers")}
                className={`font-display text-2xl sm:text-3xl lg:text-4xl font-bold transition-colors pb-1 border-b-2 ${
                  activeTab === "bestsellers"
                    ? "border-brown text-black"
                    : "border-transparent text-black/40 hover:text-black/70"
                }`}
              >
                Best Sellers
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("new")}
                className={`font-display text-2xl sm:text-3xl lg:text-4xl font-bold transition-colors pb-1 border-b-2 ${
                  activeTab === "new"
                    ? "border-brown text-black"
                    : "border-transparent text-black/40 hover:text-black/70"
                }`}
              >
                New Arrivals
              </button>
            </div>
          </div>

          <Link
            href="/products"
            className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brown hover:text-brown-light transition-colors"
          >
            <span>View All Products</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
          {displayedList.slice(0, 8).map((product, i) => (
            <ProductCard key={product.id} product={product} index={i} priority={i < 2} />
          ))}
        </div>
      </div>
    </section>
  );
}
