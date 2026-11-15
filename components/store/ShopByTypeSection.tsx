import Link from "next/link";
import { Sparkles, ArrowRight } from "lucide-react";

interface TypeTile {
  type: string;
  title: string;
  subtitle: string;
  href: string;
  badge?: string;
  bgGradient: string;
}

const TILES: TypeTile[] = [
  {
    type: "PERFUME",
    title: "Perfumes",
    subtitle: "House creations & curated originals",
    href: "/products?type=PERFUME",
    bgGradient: "from-[#2A1810] to-[#140B07]",
  },
  {
    type: "SKINCARE",
    title: "Skincare",
    subtitle: "Cleansers, toners & active serums",
    href: "/products?type=SKINCARE",
    bgGradient: "from-[#3D261C] to-[#1F120C]",
  },
  {
    type: "HAIRCARE",
    title: "Haircare",
    subtitle: "Botanical oils & restorative masks",
    href: "/products?type=HAIRCARE",
    bgGradient: "from-[#2F1F17] to-[#190F0B]",
  },
  {
    type: "BODYCARE",
    title: "Body Care",
    subtitle: "Velvet body lotions & washes",
    href: "/products?type=BODYCARE",
    bgGradient: "from-[#382318] to-[#1E110A]",
  },
  {
    type: "BUNDLE",
    title: "Value Bundles",
    subtitle: "Curated sets with built-in savings",
    href: "/bundles",
    badge: "Save Up To 30%",
    bgGradient: "from-[#4A2D1B] to-[#24130A]",
  },
];

interface ShopByTypeSectionProps {
  counts?: Record<string, number>;
}

export function ShopByTypeSection({ counts }: ShopByTypeSectionProps) {
  return (
    <section className="bg-canvas py-16 lg:py-24">
      <div className="mx-auto max-w-container px-4 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-10">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-primary">
              Categories
            </span>
            <h2 className="font-sans font-bold text-3xl sm:text-4xl font-bold text-black mt-1">
              Shop by Product Type
            </h2>
          </div>
          <Link
            href="/products"
            className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-primary hover:text-primary-hover transition-colors"
          >
            <span>View All Products</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
          {TILES.map((tile) => {
            const count = counts?.[tile.type];
            return (
              <Link
                key={tile.type}
                href={tile.href}
                className={`group relative overflow-hidden rounded-2xl bg-gradient-to-br ${tile.bgGradient} p-6 text-white shadow-luxury transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl flex flex-col justify-between min-h-[200px]`}
              >
                {/* Decorative radial overlay */}
                <div className="absolute top-0 right-0 h-32 w-32 bg-primary/10 rounded-full blur-2xl group-hover:bg-primary-hover/20 transition-all pointer-events-none" />

                <div className="relative z-10">
                  {tile.badge && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-primary/90 px-2.5 py-0.5 text-[10px] font-bold text-black uppercase tracking-wider mb-3">
                      <Sparkles className="h-2.5 w-2.5" />
                      {tile.badge}
                    </span>
                  )}
                  <h3 className="font-sans font-bold text-2xl font-bold text-white tracking-tight group-hover:text-primary transition-colors">
                    {tile.title}
                  </h3>
                  <p className="mt-1 text-xs text-white/70 line-clamp-2">
                    {tile.subtitle}
                  </p>
                </div>

                <div className="relative z-10 flex items-center justify-between pt-6 border-t border-white/10 mt-4">
                  <span className="text-xs text-white/60 font-medium">
                    {count !== undefined ? `${count} items` : "Explore"}
                  </span>
                  <div className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10 group-hover:bg-primary-hover group-hover:text-black transition-all">
                    <ArrowRight className="h-3.5 w-3.5" />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
