
"use client";

import {
  useState,
  useRef,
  useEffect,
  type PointerEvent as ReactPointerEvent,
  type MouseEvent as ReactMouseEvent,
} from "react";
import { Link } from "@/i18n/routing";
import { Sparkles, ArrowRight, ArrowLeft } from "lucide-react";
import { useLocale } from "next-intl";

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
    bgGradient: "from-[#86152D] to-[#4B0B1D]",
  },
  {
    type: "SKINCARE",
    title: "Skincare",
    subtitle: "Cleansers, toners & active serums",
    href: "/products?type=SKINCARE",
    bgGradient: "from-[#A75F73] to-[#5B2639]",
  },
  {
    type: "HAIRCARE",
    title: "Haircare",
    subtitle: "Botanical oils & restorative masks",
    href: "/products?type=HAIRCARE",
    bgGradient: "from-[#713449] to-[#321321]",
  },
  {
    type: "BODYCARE",
    title: "Body Care",
    subtitle: "Velvet body lotions & washes",
    href: "/products?type=BODYCARE",
    bgGradient: "from-[#9B5268] to-[#501D32]",
  },
  {
    type: "BUNDLE",
    title: "Value Bundles",
    subtitle: "Curated sets with built-in savings",
    href: "/bundles",
    badge: "Save Up To 30%",
    bgGradient: "from-[#6F1028] to-[#250914]",
  },
];

interface ShopByTypeSectionProps {
  counts?: Record<string, number>;
}

interface DragState {
  pointerId: number;
  startX: number;
  startScrollLeft: number;
  isRTL: boolean;
  hasMoved: boolean;
}

export function ShopByTypeSection({
  counts,
}: ShopByTypeSectionProps) {
  const locale = useLocale();
  const ar = locale === "ar";
  const [canScrollPrevious, setCanScrollPrevious] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(false);
  const [isRTL, setIsRTL] = useState(false);

  const carouselRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragState | null>(null);
  const suppressClickRef = useRef(false);

  // ==================================================
  // CAROUSEL NAVIGATION STATE
  // ==================================================
  useEffect(() => {
    const carousel = carouselRef.current;

    if (!carousel) return;

    carousel.scrollLeft = 0;

    const updateNavigation = () => {
      const rtl =
        window.getComputedStyle(carousel).direction === "rtl";

      const maxScroll = Math.max(
        0,
        carousel.scrollWidth - carousel.clientWidth
      );

      const currentScroll = rtl
        ? Math.abs(carousel.scrollLeft)
        : carousel.scrollLeft;

      const position = Math.min(
        maxScroll,
        Math.max(0, currentScroll)
      );

      setIsRTL(rtl);
      setCanScrollPrevious(position > 4);
      setCanScrollNext(position < maxScroll - 4);
    };

    updateNavigation();

    carousel.addEventListener("scroll", updateNavigation, {
      passive: true,
    });

    window.addEventListener("resize", updateNavigation);

    const resizeObserver = new ResizeObserver(updateNavigation);
    resizeObserver.observe(carousel);

    requestAnimationFrame(updateNavigation);

    return () => {
      carousel.removeEventListener("scroll", updateNavigation);
      window.removeEventListener("resize", updateNavigation);
      resizeObserver.disconnect();
    };
  }, []);

  // ==================================================
  // DESKTOP MOUSE DRAG
  // Track pointer movement on window WITHOUT pointer capture.
  // This preserves normal Link click and navigation behavior.
  // ==================================================
  useEffect(() => {
    const handleWindowPointerMove = (event: PointerEvent) => {
      const drag = dragRef.current;

      if (!drag || drag.pointerId !== event.pointerId) return;

      const deltaX = event.clientX - drag.startX;

      if (Math.abs(deltaX) > 6) {
        drag.hasMoved = true;
      }

      if (!drag.hasMoved) return;

      const carousel = carouselRef.current;

      if (!carousel) return;

      event.preventDefault();

      carousel.scrollLeft =
        drag.startScrollLeft +
        (drag.isRTL ? deltaX : -deltaX);
    };

    const finishDragging = (event: PointerEvent) => {
      const drag = dragRef.current;

      if (!drag || drag.pointerId !== event.pointerId) return;

      if (drag.hasMoved) {
        suppressClickRef.current = true;

        // Reset if the browser doesn't dispatch a click after dragging.
        window.setTimeout(() => {
          suppressClickRef.current = false;
        }, 0);
      }

      dragRef.current = null;
    };

    window.addEventListener("pointermove", handleWindowPointerMove, {
      passive: false,
    });

    window.addEventListener("pointerup", finishDragging);
    window.addEventListener("pointercancel", finishDragging);

    return () => {
      window.removeEventListener("pointermove", handleWindowPointerMove);
      window.removeEventListener("pointerup", finishDragging);
      window.removeEventListener("pointercancel", finishDragging);
    };
  }, []);

  // ==================================================
  // PREVIOUS / NEXT NAVIGATION
  // Move one card per click.
  // ==================================================
  const handleNavigation = (
    direction: "previous" | "next"
  ) => {
    const carousel = carouselRef.current;

    if (!carousel) return;

    const firstCard = carousel.querySelector<HTMLElement>(
      "[data-category-slide]"
    );

    if (!firstCard) return;

    const computedStyle = window.getComputedStyle(carousel);

    const gap =
      Number.parseFloat(computedStyle.columnGap) || 0;

    const cardWidth = firstCard.getBoundingClientRect().width;
    const distance = cardWidth + gap;

    const rtl = computedStyle.direction === "rtl";
    const multiplier = rtl ? -1 : 1;

    carousel.scrollBy({
      left:
        direction === "next"
          ? distance * multiplier
          : -distance * multiplier,
      behavior: "smooth",
    });
  };

  // ==================================================
  // DESKTOP MOUSE DOWN
  // ==================================================
  const handlePointerDown = (
    event: ReactPointerEvent<HTMLDivElement>
  ) => {
    if (event.pointerType !== "mouse" || event.button !== 0) {
      return;
    }

    suppressClickRef.current = false;

    const carousel = event.currentTarget;

    const rtl =
      window.getComputedStyle(carousel).direction === "rtl";

    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startScrollLeft: carousel.scrollLeft,
      isRTL: rtl,
      hasMoved: false,
    };

    // No setPointerCapture here:
    // native Link clicks must remain unaffected.
  };

  // ==================================================
  // PREVENT LINK CLICK ONLY AFTER ACTUAL DRAGGING
  // ==================================================
  const handleClickCapture = (
    event: ReactMouseEvent<HTMLDivElement>
  ) => {
    if (!suppressClickRef.current) return;

    event.preventDefault();
    event.stopPropagation();

    suppressClickRef.current = false;
  };

  return (
    <section className="relative overflow-hidden bg-canvas py-14 md:py-18 lg:py-20">
      <div className="mx-auto max-w-container px-4 lg:px-8">

        {/* ================================================== */}
        {/* SECTION HEADER */}
        {/* ================================================== */}
        <div className="mb-9 border-b border-line/70 pb-6">

          <span className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-primary">
            <Sparkles className="h-3.5 w-3.5" />
            {ar ? "الفئات" : "Categories"}
          </span>

          <h2 className="mt-3 font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl lg:text-5xl">
            {ar ? "تسوق حسب نوع المنتج" : "Shop by Product Type"}
          </h2>

          <p className="mt-3 max-w-lg text-sm leading-6 text-muted">
            {ar ? "اكتشف مجموعاتنا واختر ما يناسبك." : "Explore our collections and discover what suits you best."}
          </p>

        </div>

        {/* ================================================== */}
        {/* RESPONSIVE CATEGORY CAROUSEL */}
        {/* ================================================== */}
        <div className="group/carousel relative">

          {/* Carousel Track */}
          <div
            ref={carouselRef}
            aria-label={ar ? "تسوق حسب فئة المنتج" : "Shop by product category"}
            className="flex flex-nowrap snap-x snap-mandatory gap-[15px] overflow-x-auto overscroll-x-contain scroll-smooth pb-4 select-none [&::-webkit-scrollbar]:hidden "
            style={{
              scrollbarWidth: "none",
              WebkitOverflowScrolling: "touch",
              touchAction: "auto",
            }}
            onPointerDown={handlePointerDown}
            onClickCapture={handleClickCapture}
            onDragStart={(event) => event.preventDefault()}
          >
            {TILES.map((tile) => {
              const count = counts?.[tile.type];

              return (
                <Link
                  key={tile.type}
                  data-category-slide
                  href={tile.href}
                  className={`group relative flex min-w-0 shrink-0 basis-[78%] snap-start flex-col justify-between overflow-hidden rounded-[24px] border border-white/10 bg-gradient-to-br ${tile.bgGradient} p-5 text-white shadow-luxury transition-all duration-500 hover:-translate-y-1 hover:border-white/30 hover:shadow-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary sm:basis-[calc(50%-7.5px)] sm:p-6 lg:basis-[calc(25%-11.25px)]`}
                >

                  {/* Decorative Background */}
                  <div className="pointer-events-none absolute -end-12 -top-12 h-40 w-40 rounded-full bg-blush/15 blur-3xl transition-all duration-500 group-hover:bg-blush/25" />

                  <div className="pointer-events-none absolute -bottom-20 -start-16 h-48 w-48 rounded-full border border-white/[0.08] transition-transform duration-700 group-hover:scale-125" />

                  {/* Top Content */}
                  <div className="relative z-10">

                    <div className="mb-5 flex items-center justify-between">

                      <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-blush/90">
                      {ar ? ({ PERFUME: "عطور", SKINCARE: "عناية بالبشرة", HAIRCARE: "عناية بالشعر", BODYCARE: "عناية بالجسم", BUNDLE: "باقات" } as Record<string, string>)[tile.type] : tile.type}
                      </span>

                      <span className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-white/10 transition-all duration-300 group-hover:bg-white/20">
                        <Sparkles className="h-4 w-4 text-blush" />
                      </span>

                    </div>

                    {/* Special Badge */}
                    {tile.badge && (
                      <span className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/15 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-white shadow-sm">
                        <Sparkles className="h-3 w-3" />
                        {ar ? "وفر حتى ٣٠٪" : tile.badge}
                      </span>
                    )}

                    {/* Title */}
                    <h3 className="font-serif text-2xl font-semibold tracking-tight text-white transition-colors duration-300 group-hover:text-blush sm:text-3xl">
                      {ar ? ({ PERFUME: "العطور", SKINCARE: "العناية بالبشرة", HAIRCARE: "العناية بالشعر", BODYCARE: "العناية بالجسم", BUNDLE: "باقات مميزة" } as Record<string, string>)[tile.type] : tile.title}
                    </h3>

                    {/* Subtitle */}
                    <p className="mt-2 max-w-[220px] text-xs leading-6 text-white/75">
                      {ar ? ({ PERFUME: "ابتكارات POTION وعطور أصلية مختارة", SKINCARE: "منظفات وتونر وسيروم فعال", HAIRCARE: "زيوت نباتية وأقنعة ترميمية", BODYCARE: "لوشن وغسول للجسم", BUNDLE: "مجموعات مختارة مع توفير مضمون" } as Record<string, string>)[tile.type] : tile.subtitle}
                    </p>

                  </div>

                  {/* Bottom Content */}
                  <div className="relative z-10 mt-9 flex items-center justify-between border-t border-white/20 pt-4">

                    <span className="text-xs font-medium text-white/75">
                      {count !== undefined
                        ? `${count} ${ar ? "منتج" : "items"}`
                        : (ar ? "اكتشف المجموعة" : "Explore Collection")}
                    </span>

                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-white transition-all duration-300 group-hover:translate-x-1 group-hover:bg-white group-hover:text-burgundy">
                      <ArrowRight className="h-4 w-4 rtl:rotate-180" />
                    </span>

                  </div>

                  {/* Hover Highlight */}
                  <div className="pointer-events-none absolute inset-0 rounded-[24px] ring-1 ring-inset ring-white/0 transition-all duration-300 group-hover:ring-white/10" />

                </Link>
              );
            })}
          </div>

          {/* ================================================== */}
          {/* CENTERED NAVIGATION BUTTONS */}
          {/* ================================================== */}
          <div className="pointer-events-none absolute inset-x-0 top-[45%] z-20 hidden -translate-y-1/2 items-center justify-between lg:flex">

            {/* Previous */}
            <button
              type="button"
              onClick={() => handleNavigation("previous")}
              disabled={!canScrollPrevious}
              aria-label={ar ? "الفئات السابقة" : "Previous categories"}
              className={`pointer-events-auto absolute flex h-11 w-11 items-center justify-center rounded-full border border-line bg-white/95 text-burgundy shadow-lg backdrop-blur-sm transition-all duration-300 hover:scale-110 hover:border-primary hover:bg-burgundy hover:text-white disabled:pointer-events-none disabled:opacity-0 ${
                isRTL ? "-end-4" : "-start-4"
              }`}
            >
              {isRTL ? (
                <ArrowRight className="h-5 w-5 rtl:rotate-180" />
              ) : (
                <ArrowLeft className="h-5 w-5" />
              )}
            </button>

            {/* Next */}
            <button
              type="button"
              onClick={() => handleNavigation("next")}
              disabled={!canScrollNext}
              aria-label={ar ? "الفئات التالية" : "Next categories"}
              className={`pointer-events-auto absolute flex h-11 w-11 items-center justify-center rounded-full border border-line bg-white/95 text-burgundy shadow-lg backdrop-blur-sm transition-all duration-300 hover:scale-110 hover:border-primary hover:bg-burgundy hover:text-white disabled:pointer-events-none disabled:opacity-0 ${
                isRTL ? "-start-4" : "-end-4"
              }`}
            >
              {isRTL ? (
                <ArrowLeft className="h-5 w-5" />
              ) : (
                <ArrowRight className="h-5 w-5 rtl:rotate-180" />
              )}
            </button>

          </div>
        </div>

        {/* ================================================== */}
        {/* VIEW ALL - CENTERED BETWEEN DIVIDER LINES */}
        {/* ================================================== */}
        <div className="mt-8 flex w-full items-center gap-4">

          <span className="h-px min-w-0 flex-1 bg-primary/30" />

          <Link
            href="/products"
            className="group inline-flex shrink-0 items-center gap-2 rounded-full border border-primary/20 bg-burgundy px-6 py-3 text-[10px] font-bold uppercase tracking-wider text-white shadow-sm transition-all duration-300 hover:border-primary hover:bg-primary hover:shadow-md"
          >
            <span>{ar ? "عرض كل المنتجات" : "View All Products"}</span>

            <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1 rtl:rotate-180" />
          </Link>

          <span className="h-px min-w-0 flex-1 bg-primary/30" />

        </div>

      </div>
    </section>
  );
}
