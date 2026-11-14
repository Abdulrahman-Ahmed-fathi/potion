import Link from "next/link";
import { Sparkles, ArrowRight, Award, FlaskConical, MapPin } from "lucide-react";
import { ProductCard } from "@/components/store/ProductCard";
import type { ProductWithCategory } from "@/lib/products";

interface PotionLineSectionProps {
  products: ProductWithCategory[];
  title?: string;
  storyText?: string;
}

export function PotionLineSection({
  products,
  title = "Crafted in Egypt with Global Standards",
  storyText,
}: PotionLineSectionProps) {
  const defaultStory =
    "POTION was founded with one clear commitment: crafting Egyptian beauty and personal fragrances that rival the world's most prestigious perfume houses. Every fragrance, serum, and body elixir is formulated and manufactured locally in Egypt using cruelty-free, skin-tested ingredients and authentic perfume oils.";

  return (
    <section className="bg-white py-16 lg:py-24 border-b border-cream-dark">
      <div className="mx-auto max-w-container px-4 lg:px-8">
        {/* Editorial Story Block */}
        <div className="rounded-3xl border border-cream-dark bg-cream/30 p-8 sm:p-12 lg:p-16 mb-16 shadow-luxury">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-gold bg-gold/15 px-3 py-1 rounded-full">
                <Sparkles className="h-3 w-3 text-gold" />
                The POTION House Line
              </span>
              <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-black tracking-tight leading-tight">
                {title}
              </h2>
              <p className="text-sm sm:text-base text-black/70 leading-relaxed font-body">
                {storyText || defaultStory}
              </p>

              <div className="pt-2">
                <Link
                  href="/brands/potion"
                  className="inline-flex items-center gap-2 rounded-xl bg-brown px-6 py-3 text-xs font-bold uppercase tracking-wider text-white shadow-luxury-sm hover:bg-brown-light transition-all"
                >
                  <span>Explore House Collection</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-3.5">
              <div className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-white border border-cream-dark shadow-xs">
                <div className="h-10 w-10 shrink-0 rounded-xl bg-gold/20 flex items-center justify-center text-brown">
                  <MapPin className="h-5 w-5 text-gold" />
                </div>
                <div>
                  <p className="text-xs font-bold text-black">100% Egyptian Made</p>
                  <p className="text-[11px] text-black/50">Formulated and bottled in Cairo, Egypt</p>
                </div>
              </div>

              <div className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-white border border-cream-dark shadow-xs">
                <div className="h-10 w-10 shrink-0 rounded-xl bg-gold/20 flex items-center justify-center text-brown">
                  <FlaskConical className="h-5 w-5 text-gold" />
                </div>
                <div>
                  <p className="text-xs font-bold text-black">Premium Ingredients</p>
                  <p className="text-[11px] text-black/50">High concentration oils & gentle formulas</p>
                </div>
              </div>

              <div className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-white border border-cream-dark shadow-xs">
                <div className="h-10 w-10 shrink-0 rounded-xl bg-gold/20 flex items-center justify-center text-brown">
                  <Award className="h-5 w-5 text-gold" />
                </div>
                <div>
                  <p className="text-xs font-bold text-black">Authentic Quality</p>
                  <p className="text-[11px] text-black/50">Tested for performance & longevity</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Featured POTION Products Grid */}
        <div className="space-y-8">
          <div className="flex items-end justify-between">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-gold">
                House Products
              </span>
              <h3 className="font-display text-2xl sm:text-3xl font-bold text-black mt-1">
                Handcrafted by POTION
              </h3>
            </div>
            <Link
              href="/brands/potion"
              className="flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-brown hover:text-brown-light"
            >
              <span>View All</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
            {products.slice(0, 4).map((p, i) => (
              <ProductCard key={p.id} product={p} index={i} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
