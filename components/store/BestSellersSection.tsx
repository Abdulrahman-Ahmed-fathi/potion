
"use client";

import {
  useState,
  useRef,
  useEffect,
  type PointerEvent as ReactPointerEvent,
  type MouseEvent as ReactMouseEvent,
} from "react";
import { Link } from "@/i18n/routing";
import { ArrowLeft, ArrowRight, Sparkles } from "lucide-react";
import { ProductCard } from "./ProductCard";
import { useLocale } from "next-intl";
import type { ProductWithCategory } from "@/lib/products";

interface BestSellersSectionProps {
  products: ProductWithCategory[];
  newArrivals?: ProductWithCategory[];
}

interface DragState {
  pointerId: number;
  startX: number;
  startScrollLeft: number;
  isRTL: boolean;
  hasMoved: boolean;
}

export function BestSellersSection({
  products,
  newArrivals = [],
}: BestSellersSectionProps) {
  const locale = useLocale();
  const ar = locale === "ar";
  const [activeTab, setActiveTab] = useState<"bestsellers" | "new">(
    "bestsellers"
  );

  const [canScrollPrevious, setCanScrollPrevious] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(false);
  const [isRTL, setIsRTL] = useState(false);

  const carouselRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragState | null>(null);
  const suppressClickRef = useRef(false);

  // Preserve existing tab and fallback logic.
  const displayedList =
    activeTab === "bestsellers"
      ? products
      : newArrivals.length > 0
        ? newArrivals
        : products;

  // Maximum 8 products per section.
  const featuredProducts = displayedList.slice(0, 8);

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
  }, [activeTab, featuredProducts.length]);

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
      "[data-product-slide]"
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
  // DESKTOP MOUSE DRAG
  // ==================================================
  const handlePointerDown = (
    event: ReactPointerEvent<HTMLDivElement>
  ) => {
    // Touch is handled natively by the browser.
    if (event.pointerType !== "mouse" || event.button !== 0) {
      return;
    }

    const carousel = event.currentTarget;

    suppressClickRef.current = false;

    const rtl =
      window.getComputedStyle(carousel).direction === "rtl";

    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startScrollLeft: carousel.scrollLeft,
      isRTL: rtl,
      hasMoved: false,
    };

    carousel.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (
    event: ReactPointerEvent<HTMLDivElement>
  ) => {
    const drag = dragRef.current;

    if (!drag || drag.pointerId !== event.pointerId) return;

    const deltaX = event.clientX - drag.startX;

    if (Math.abs(deltaX) > 6) {
      drag.hasMoved = true;
    }

    if (!drag.hasMoved) return;

    event.preventDefault();

    event.currentTarget.scrollLeft =
      drag.startScrollLeft +
      (drag.isRTL ? deltaX : -deltaX);
  };

  const handlePointerUp = (
    event: ReactPointerEvent<HTMLDivElement>
  ) => {
    const drag = dragRef.current;

    if (!drag || drag.pointerId !== event.pointerId) return;

    if (drag.hasMoved) {
      suppressClickRef.current = true;
    }

    dragRef.current = null;

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const handlePointerCancel = (
    event: ReactPointerEvent<HTMLDivElement>
  ) => {
    if (dragRef.current?.pointerId === event.pointerId) {
      dragRef.current = null;
    }
  };

  // Prevent accidental product navigation after mouse dragging.
  const handleClickCapture = (
    event: ReactMouseEvent<HTMLDivElement>
  ) => {
    if (!suppressClickRef.current) return;

    event.preventDefault();
    event.stopPropagation();

    suppressClickRef.current = false;
  };

  if (products.length === 0 && newArrivals.length === 0) {
    return null;
  }

  return (
    <section className="relative bg-canvas py-14 md:py-18 lg:py-20">
      <div className="mx-auto max-w-container px-4 lg:px-8">

        {/* ================================================== */}
        {/* SECTION HEADER */}
        {/* ================================================== */}
        <div className="mb-9 flex flex-col gap-5 border-b border-line/70 pb-6 sm:flex-row sm:items-end sm:justify-between">

          <div>
            <span className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-primary">
              <Sparkles className="h-3.5 w-3.5" />
              {ar ? "اختيارات مختارة" : "Curated Picks"}
            </span>

            {/* Tabs */}
            <div
              role="tablist"
              aria-label={ar ? "مجموعات المنتجات المميزة" : "Featured product collections"}
              className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "bestsellers"}
                onClick={() => setActiveTab("bestsellers")}
                className={`border-b-2 pb-2 font-serif text-2xl font-semibold transition-all duration-300 sm:text-3xl lg:text-4xl ${
                  activeTab === "bestsellers"
                    ? "border-primary text-burgundy"
                    : "border-transparent text-muted hover:text-ink"
                }`}
              >
                {ar ? "الأكثر مبيعًا" : "Best Sellers"}
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "new"}
                onClick={() => setActiveTab("new")}
                className={`border-b-2 pb-2 font-serif text-2xl font-semibold transition-all duration-300 sm:text-3xl lg:text-4xl ${
                  activeTab === "new"
                    ? "border-primary text-burgundy"
                    : "border-transparent text-muted hover:text-ink"
                }`}
              >
                {ar ? "وصل حديثًا" : "New Arrivals"}
              </button>
            </div>

            <p className="mt-3 text-xs text-muted sm:text-sm">
              {ar ? "اكتشف المنتجات التي تستحق إضافتها إلى مجموعتك." : "Discover the pieces worth adding to your collection."}
            </p>
          </div>

        </div>

        {/* ================================================== */}
        {/* RESPONSIVE CAROUSEL */}
        {/* ================================================== */}
        <div className="group/carousel relative">

          {/* Products Track */}
          <div
            key={activeTab}
            ref={carouselRef}
            aria-label={
              activeTab === "bestsellers"
                ? (ar ? "المنتجات الأكثر مبيعًا" : "Best Sellers products")
                : (ar ? "المنتجات الجديدة" : "New Arrivals products")
            }
            className="flex flex-nowrap snap-x snap-mandatory gap-[15px] overflow-x-auto overscroll-x-contain scroll-smooth pb-4 select-none [&::-webkit-scrollbar]:hidden "
            style={{
              scrollbarWidth: "none",
              WebkitOverflowScrolling: "touch",
              touchAction: "auto",
            }}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerCancel}
            onClickCapture={handleClickCapture}
            onDragStart={(event) => event.preventDefault()}
          >
            {featuredProducts.map((product, i) => (
              <div
                key={product.id}
                data-product-slide
                className="min-w-0 shrink-0 basis-[72%] snap-start sm:basis-[calc(50%-7.5px)] lg:basis-[calc(25%-11.25px)]"
              >
                <ProductCard
                  product={product}
                  index={i}
                  priority={i < 2}
                />
              </div>
            ))}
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
              aria-label={ar ? "المنتجات السابقة" : "Previous products"}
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
              aria-label={ar ? "المنتجات التالية" : "Next products"}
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
        {/* VIEW ALL - CENTERED INSIDE DIVIDER LINE */}
        {/* ================================================== */}
        <div className="relative mt-8 flex justify-center">

          {/* Horizontal Divider */}
          <div
            className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-line/70"
            aria-hidden="false"
          />

          {/* View All Button */}
          <Link
            href="/products"
            className="group relative z-10 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-burgundy px-6 py-3 text-[10px] font-bold uppercase tracking-wider text-white shadow-sm transition-all duration-300 hover:border-primary hover:bg-primary hover:shadow-md"
          >
            <span>{ar ? "عرض كل المنتجات" : "View All Products"}</span>

            <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1 rtl:rotate-180" />
          </Link>

        </div>

      </div>
    </section>
  );
}
