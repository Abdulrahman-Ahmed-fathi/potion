
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "@/i18n/routing";
import {
  Sparkles,
  ArrowRight,
  ArrowLeft,
  Award,
  FlaskConical,
  MapPin,
  Check,
} from "lucide-react";
import { ProductCard } from "@/components/store/ProductCard";
import type { ProductWithCategory } from "@/lib/products";
import { useLocale } from "next-intl";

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
  const ar = useLocale() === "ar";
  const carouselRef = useRef<HTMLDivElement>(null);

  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const featuredProducts = products.slice(0, 8);
  const displayTitle = ar && title === "Crafted in Egypt with Global Standards"
    ? "صناعة مصرية بمعايير عالمية"
    : title;

  const defaultStory = ar
    ? "تأسست POTION برؤية واضحة: ابتكار عطور ومنتجات جمال مصرية تنافس أرقى دور العطور العالمية. نصنع العطور والسيروم ومنتجات الجسم في مصر بمكونات لطيفة على البشرة وزيوت عطرية أصلية."
    : "POTION was founded with one clear commitment: crafting Egyptian beauty and personal fragrances that rival the world's most prestigious perfume houses. Every fragrance, serum, and body elixir is formulated and manufactured locally in Egypt using cruelty-free, skin-tested ingredients and authentic perfume oils.";

  const features = [
    {
      icon: MapPin,
      title: ar ? "صناعة مصرية ١٠٠٪" : "100% Egyptian Made",
      description: ar ? "تركيبات وتعبئة في القاهرة، مصر" : "Formulated and bottled in Cairo, Egypt",
    },
    {
      icon: FlaskConical,
      title: ar ? "مكونات مميزة" : "Premium Ingredients",
      description: ar ? "زيوت عالية التركيز وتركيبات لطيفة" : "High concentration oils & gentle formulas",
    },
    {
      icon: Award,
      title: ar ? "جودة موثوقة" : "Authentic Quality",
      description: ar ? "مختبرة للأداء والثبات" : "Tested for performance & longevity",
    },
  ];

  // Check the available horizontal scroll directions.
  const updateScrollState = useCallback(() => {
    const carousel = carouselRef.current;
    if (!carousel) return;

    const isRTL = getComputedStyle(carousel).direction === "rtl";

    const maxScroll = carousel.scrollWidth - carousel.clientWidth;
    const position = isRTL
      ? Math.abs(carousel.scrollLeft)
      : carousel.scrollLeft;

    const hasOverflow = maxScroll > 2;

    setCanScrollLeft(
      hasOverflow && (isRTL ? position < maxScroll - 2 : position > 2)
    );

    setCanScrollRight(
      hasOverflow && (isRTL ? position > 2 : position < maxScroll - 2)
    );
  }, []);

  // Move exactly one product card per click.
  const scrollCarousel = useCallback((direction: "left" | "right") => {
    const carousel = carouselRef.current;
    if (!carousel) return;

    const firstCard = carousel.firstElementChild as HTMLElement | null;
    if (!firstCard) return;

    const cardWidth = firstCard.getBoundingClientRect().width;
    const styles = getComputedStyle(carousel);
    const gap = parseFloat(styles.columnGap) || 0;

    const distance = cardWidth + gap;

    carousel.scrollBy({
      left: direction === "left" ? -distance : distance,
      behavior: "smooth",
    });
  }, []);

  useEffect(() => {
    const carousel = carouselRef.current;
    if (!carousel) return;

    updateScrollState();

    carousel.addEventListener("scroll", updateScrollState, {
      passive: true,
    });

    window.addEventListener("resize", updateScrollState);

    const resizeObserver = new ResizeObserver(updateScrollState);
    resizeObserver.observe(carousel);

    return () => {
      carousel.removeEventListener("scroll", updateScrollState);
      window.removeEventListener("resize", updateScrollState);
      resizeObserver.disconnect();
    };
  }, [updateScrollState, featuredProducts.length]);

  return (
    <section className="relative overflow-hidden bg-canvas py-14 md:py-20 lg:py-24">
      <div className="mx-auto max-w-container px-4 lg:px-8">

        {/* ================================================== */}
        {/* POTION EDITORIAL STORY */}
        {/* ================================================== */}

        <div className="relative mb-20 overflow-hidden rounded-[28px] border border-line/70 bg-blush/40 shadow-luxury-sm">

          {/* Decorative Background */}
          <div className="pointer-events-none absolute -end-24 -top-28 h-80 w-80 rounded-full border border-primary/10" />
          <div className="pointer-events-none absolute -end-12 -top-16 h-64 w-64 rounded-full border border-primary/10" />
          {/* rtl-allow: decorative background glow */}
          <div className="pointer-events-none absolute -bottom-28 start-[30%] h-72 w-72 rounded-full bg-primary/[0.04] blur-3xl" />

          <div className="relative grid grid-cols-1 items-center gap-10 p-6 sm:p-10 lg:grid-cols-12 lg:gap-12 lg:p-14">

            {/* Story Content */}
            <div className="lg:col-span-7">

              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-primary/15 bg-white/70 px-4 py-2">
                <Sparkles className="h-3.5 w-3.5 text-primary" />

                <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-primary">
                  {ar ? "مجموعة POTION" : "The POTION House Line"}
                </span>
              </div>

              <h2 className="max-w-2xl font-serif text-3xl font-semibold leading-[1.2] tracking-tight text-ink sm:text-4xl lg:text-5xl">
                {displayTitle}
              </h2>

              <div className="mt-5 flex items-center gap-3">
                <span className="h-[2px] w-10 bg-primary" />

                <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-primary">
                  {ar ? "صُنعت بهدف وبعناية" : "Made with purpose. Crafted with care."}
                </span>
              </div>

              <p className="mt-6 max-w-2xl text-sm leading-7 text-muted sm:text-base sm:leading-8">
                {storyText || defaultStory}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-5">
                <Link
                  href="/brands/potion"
                  className="group inline-flex items-center gap-3 rounded-full bg-burgundy px-6 py-3.5 text-xs font-bold uppercase tracking-wider text-white shadow-sm transition-all duration-300 hover:bg-primary hover:shadow-md"
                >
                  <span>{ar ? "اكتشف مجموعة POTION" : "Explore House Collection"}</span>

                  <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" />
                </Link>

                <span className="text-[10px] font-medium uppercase tracking-wider text-muted">
                  {ar ? "فن الجمال المصري" : "The Art of Egyptian Beauty"}
                </span>
              </div>

            </div>

            {/* POTION Values */}
            <div className="relative lg:col-span-5">

              <div className="relative overflow-hidden rounded-2xl bg-burgundy p-6 text-white shadow-luxury sm:p-8">

                {/* Decorative Elements */}
                <div className="pointer-events-none absolute -end-16 -top-16 h-48 w-48 rounded-full border border-white/10" />
                <div className="pointer-events-none absolute -end-8 -top-8 h-32 w-32 rounded-full border border-white/10" />

                <div className="relative z-10 mb-7 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-blush">
                      {ar ? "معاييرنا" : "Our Standards"}
                    </span>

                    <h3 className="mt-2 font-serif text-2xl font-semibold text-white">
                      {ar ? "ما يميز POTION" : "The POTION Difference"}
                    </h3>
                  </div>

                  <div className="flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-white/10">
                    <Sparkles className="h-5 w-5 text-blush" />
                  </div>
                </div>

                <div className="relative z-10 space-y-5">
                  {features.map((feature, index) => {
                    const Icon = feature.icon;

                    return (
                      <div key={feature.title}>
                        <div className="flex items-center gap-4">

                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/10">
                            <Icon className="h-5 w-5 text-blush" />
                          </div>

                          <div className="min-w-0">
                            <h4 className="text-sm font-semibold text-white">
                              {feature.title}
                            </h4>

                            <p className="mt-1 text-xs leading-relaxed text-white/60">
                              {feature.description}
                            </p>
                          </div>

                          <Check className="ms-auto h-4 w-4 shrink-0 text-blush/80" />

                        </div>

                        {index !== features.length - 1 && (
                          <div className="mt-5 h-px bg-white/10" />
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="pointer-events-none absolute -bottom-20 -start-16 h-48 w-48 rounded-full bg-primary/30 blur-3xl" />

              </div>

              {/* Small Editorial Label */}
              <div className="mt-4 flex items-center justify-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">
                <span className="h-px w-6 bg-primary/50" />
                {ar ? "صُنع بفخر في مصر" : "Proudly Made in Egypt"}
                <span className="h-px w-6 bg-primary/50" />
              </div>

            </div>
          </div>
        </div>

        {/* ================================================== */}
        {/* FEATURED POTION PRODUCTS */}
        {/* ================================================== */}

        <div className="space-y-8">

          {/* Products Header */}
          <div className="border-b border-line/70 pb-5">
            <span className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-primary">
              <Sparkles className="h-3.5 w-3.5" />
              {ar ? "منتجات POTION" : "House Products"}
            </span>

            <h3 className="mt-2 font-serif text-3xl font-semibold text-ink sm:text-4xl">
              {ar ? "صناعة POTION بحرفية" : "Handcrafted by POTION"}
            </h3>

            <p className="mt-2 text-sm text-muted">
              {ar ? "اكتشف المجموعة المميزة من خط POTION." : "Discover the signature collection from our house line."}
            </p>
          </div>

          {/* Products Carousel */}
          <div className="relative">

            {/* Desktop Previous - Physical Right */}
            {canScrollRight && (
              <button
                type="button"
                onClick={() => scrollCarousel("right")}
              aria-label={ar ? "تصفح المنتجات التالية" : "Scroll products right"}
                className="absolute -end-3 top-[45%] z-20 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-white text-primary shadow-md transition-all duration-300 hover:border-primary hover:bg-burgundy hover:text-white lg:flex"
              >
                <ArrowRight className="h-5 w-5 rtl:rotate-180" />
              </button>
            )}

            {/* Desktop Next - Physical Left */}
            {canScrollLeft && (
              <button
                type="button"
                onClick={() => scrollCarousel("left")}
              aria-label={ar ? "تصفح المنتجات السابقة" : "Scroll products left"}
                className="absolute -start-3 top-[45%] z-20 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-white text-primary shadow-md transition-all duration-300 hover:border-primary hover:bg-burgundy hover:text-white lg:flex"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
            )}

            <div
              ref={carouselRef}
              dir="inherit"
              className="flex flex-nowrap snap-x snap-mandatory gap-[15px] overflow-x-auto overscroll-x-contain scroll-smooth pb-4 select-none [&::-webkit-scrollbar]:hidden"
              style={{
                scrollbarWidth: "none",
                touchAction: "auto",
              }}
            >
              {featuredProducts.map((product, index) => (
                <div
                  key={product.id}
                  className="min-w-0 basis-[72%] shrink-0 snap-start sm:basis-[calc(50%-7.5px)] lg:basis-[calc(25%-11.25px)]"
                >
                  <ProductCard
                    product={product}
                    index={index}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* View All - Centered Between Divider Lines */}
          <div className="flex items-center gap-5 pt-2">
            <span className="h-px flex-1 bg-primary/30" />

            <Link
              href="/brands/potion"
              className="group inline-flex shrink-0 items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-primary transition-colors duration-300 hover:text-primary-hover sm:text-xs"
            >
              <span>{ar ? "عرض كل المنتجات" : "View All Products"}</span>

              <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" />
            </Link>

            <span className="h-px flex-1 bg-primary/30" />
          </div>

        </div>
      </div>
    </section>
  );
}
