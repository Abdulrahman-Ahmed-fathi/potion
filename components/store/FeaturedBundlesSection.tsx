
"use client";

import {
  useState,
  useRef,
  useEffect,
  type PointerEvent as ReactPointerEvent,
  type MouseEvent as ReactMouseEvent,
} from "react";
import { Link } from "@/i18n/routing";
import {
  Sparkles,
  ArrowRight,
  ArrowLeft,
  Check,
  Package,
} from "lucide-react";
import { formatPrice } from "@/lib/utils";
import { localized } from "@/lib/i18n-content";
import { SafeImage } from "@/components/store/SafeImage";
import type { ProductWithCategory } from "@/lib/products";
import { useLocale } from "next-intl";

interface FeaturedBundlesSectionProps {
  bundles: ProductWithCategory[];
}

interface DragState {
  pointerId: number;
  startX: number;
  startScrollLeft: number;
  isRTL: boolean;
  hasMoved: boolean;
}

export function FeaturedBundlesSection({
  bundles,
}: FeaturedBundlesSectionProps) {
  const locale = useLocale();
  const ar = locale === "ar";
  const [canScrollPrevious, setCanScrollPrevious] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(false);
  const [isRTL, setIsRTL] = useState(false);

  const carouselRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragState | null>(null);
  const suppressClickRef = useRef(false);

  // Maximum 8 bundles.
  const featuredBundles = bundles?.slice(0, 8) ?? [];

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
  }, [featuredBundles.length]);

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
      "[data-bundle-slide]"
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
  // Track movement on window without pointer capture.
  // This preserves normal Link navigation.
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
      window.removeEventListener(
        "pointermove",
        handleWindowPointerMove
      );

      window.removeEventListener("pointerup", finishDragging);
      window.removeEventListener("pointercancel", finishDragging);
    };
  }, []);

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
  };

  // ==================================================
  // PREVENT CLICK ONLY AFTER ACTUAL MOUSE DRAGGING
  // ==================================================

  const handleClickCapture = (
    event: ReactMouseEvent<HTMLDivElement>
  ) => {
    if (!suppressClickRef.current) return;

    event.preventDefault();
    event.stopPropagation();

    suppressClickRef.current = false;
  };

  // ==================================================
  // CONDITIONAL RETURN
  // Must be AFTER all Hooks.
  // ==================================================

  if (featuredBundles.length === 0) return null;

  return (
    <section className="relative overflow-hidden bg-blush/40 py-14 md:py-18 lg:py-20">
      <div className="mx-auto max-w-container px-4 lg:px-8">

        {/* ================================================== */}
        {/* SECTION HEADER */}
        {/* ================================================== */}

        <div className="mb-9 flex flex-col gap-5 border-b border-line/70 pb-6 sm:flex-row sm:items-end sm:justify-between">

          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-primary/15 bg-white/70 px-4 py-2 text-[10px] font-bold uppercase tracking-[0.2em] text-primary">
              <Sparkles className="h-3.5 w-3.5" />
              {ar ? "باقات توفر مميز" : "Special Value Sets"}
            </span>

            <h2 className="mt-3 font-serif text-3xl font-semibold leading-tight text-ink sm:text-4xl lg:text-5xl">
              {ar ? "باقات مختارة" : "Featured Bundles"}
              <span className="block font-normal italic text-primary">
                {ar ? "وباقات هدايا" : "& Gift Sets"}
              </span>
            </h2>

            <p className="mt-3 max-w-lg text-sm leading-6 text-muted">
              {ar ? "مجموعات مختارة بعناية تجمع منتجاتك المفضلة بقيمة مميزة." : "Thoughtfully curated collections, bringing your favorites together at exceptional value."}
            </p>
          </div>

          {/* Explore All */}
          <Link
            href="/bundles"
            className="group inline-flex w-fit shrink-0 items-center gap-2 rounded-full bg-burgundy px-5 py-3 text-[10px] font-bold uppercase tracking-wider text-white transition-all duration-300 hover:bg-primary"
          >
            <span>{ar ? "اكتشف كل الباقات" : "Explore All Bundles"}</span>

            <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1 rtl:rotate-180" />
          </Link>

        </div>

        {/* ================================================== */}
        {/* RESPONSIVE BUNDLES CAROUSEL */}
        {/* ================================================== */}

        <div className="group/carousel relative">

          {/* Carousel Track */}
          <div
            ref={carouselRef}
            aria-label={ar ? "الباقات المختارة" : "Featured bundles"}
            className="flex flex-nowrap snap-x snap-mandatory gap-[15px] overflow-x-auto overscroll-x-contain scroll-smooth pb-4 select-none [&::-webkit-scrollbar]:hidden"
            style={{
              scrollbarWidth: "none",
              WebkitOverflowScrolling: "touch",
              touchAction: "auto",
            }}
            onPointerDown={handlePointerDown}
            onClickCapture={handleClickCapture}
            onDragStart={(event) => event.preventDefault()}
          >
            {featuredBundles.map((bundle) => {
              const pricing = bundle.bundlePricing;
              const savingsAmount = pricing?.savingsAmount || 0;
              const savingsPercent = pricing?.savingsPercent || 0;

              const regularTotal =
                pricing?.regularTotal ||
                bundle.comparePrice ||
                bundle.price;

              return (
                <article
                  key={bundle.id}
                  data-bundle-slide
                  className="group flex min-w-0 shrink-0 basis-[85%] snap-start flex-col overflow-hidden rounded-3xl border border-line/70 bg-surface shadow-sm transition-all duration-500 hover:-translate-y-1 hover:border-primary/30 hover:shadow-luxury sm:basis-[calc(50%-7.5px)] lg:basis-[calc(33.333%-10px)]"
                >

                  {/* BUNDLE IMAGE */}
                  <div className="relative m-3 mb-0 aspect-[4/3] overflow-hidden rounded-2xl bg-blush/40">

                    <SafeImage
                      src={bundle.imageUrl}
                      alt={localized(bundle, "name", locale)}
                      fill
                      className="object-cover transition-transform duration-700 group-hover:scale-105"
                      sizes="(max-width: 640px) 85vw, (max-width: 1024px) 50vw, 33vw"
                    />

                    <div className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-black/5" />

                    {/* Badges */}
                    <div className="absolute start-3 top-3 flex flex-wrap gap-2">

                      <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-burgundy shadow-sm">
                        <Package className="h-3 w-3" />
                        {ar ? "باقة" : "Bundle"}
                      </span>

                      {savingsAmount > 0 && (
                        <span className="rounded-full bg-burgundy px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-white shadow-sm">
                          {ar ? "وفّر" : "Save"} {savingsPercent}%
                        </span>
                      )}

                    </div>

                    {/* Included Products Count */}
                    {bundle.bundleItems &&
                      bundle.bundleItems.length > 0 && (
                        <div className="absolute bottom-3 end-3 rounded-full border border-white/20 bg-black/40 px-3 py-1.5 text-[10px] font-semibold text-white backdrop-blur-md">
                          {bundle.bundleItems.length} {ar ? "منتجات مشمولة" : "Included Products"}
                        </div>
                      )}

                  </div>

                  {/* BUNDLE DETAILS */}
                  <div className="flex flex-1 flex-col p-4 sm:p-5">

                    {/* Brand */}
                    {bundle.brand && (
                      <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.17em] text-primary">
                        {localized(bundle.brand, "name", locale)}
                      </p>
                    )}

                    {/* Title */}
                    <h3 className="font-serif text-xl font-semibold leading-snug text-ink transition-colors duration-300 group-hover:text-primary">
                      <Link href={`/products/${bundle.slug}`}>
                        {localized(bundle, "name", locale)}
                      </Link>
                    </h3>

                    {/* Description */}
                    <p className="mt-2 line-clamp-2 text-xs leading-6 text-muted">
                      {localized(bundle, "description", locale) || (ar
                        ? "مجموعة فاخرة مختارة بعناية لتمنحك عطورًا متناسقة وقيمة أفضل."
                        : "A complete luxury set curated for maximum fragrance performance and value.")}
                    </p>

                    {/* INCLUDED PRODUCTS */}
                    {bundle.bundleItems &&
                      bundle.bundleItems.length > 0 && (
                        <div className="mt-4 border-t border-line/70 pt-4">

                          <div className="mb-3 flex items-center justify-between">
                            <h4 className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink">
                              {ar ? "محتويات المجموعة" : "Inside This Set"}
                            </h4>

                            <span className="text-[10px] text-muted">
                              {bundle.bundleItems.length} {ar ? "عناصر" : "Items"}
                            </span>
                          </div>

                          <div className="space-y-2">
                            {bundle.bundleItems.map((item, idx) => (
                              <div
                                key={idx}
                                className="flex items-center justify-between gap-2 rounded-xl border border-line/50 bg-canvas/70 px-3 py-2.5"
                              >

                                <div className="flex min-w-0 items-center gap-2">

                                  <Check className="h-3.5 w-3.5 shrink-0 text-primary" />

                                  <span className="truncate text-xs font-medium text-ink/80">
                                    {localized(item.variant.product, "name", locale)}
                                  </span>

                                  {item.variant.size && (
                                    <span className="shrink-0 text-[10px] text-muted">
                                      ({item.variant.size})
                                    </span>
                                  )}

                                </div>

                                <span className="shrink-0 text-[10px] font-medium tabular-nums text-muted">
                                  {ar ? "الكمية:" : "Qty:"} {item.quantity}
                                </span>

                              </div>
                            ))}
                          </div>

                        </div>
                      )}

                    {/* PRICING & CTA */}
                    <div className="mt-auto pt-5">

                      <div className="mb-4 border-t border-line/70" />

                      <div className="flex items-end justify-between gap-3">

                        <div className="min-w-0">

                          <span className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.13em] text-muted">
                            {ar ? "سعر الباقة" : "Bundle Price"}
                          </span>

                          <div className="flex flex-wrap items-baseline gap-2">

                            <span className="font-serif text-2xl font-bold text-burgundy">
                              {formatPrice(bundle.price)}
                            </span>

                            {regularTotal > bundle.price && (
                              <span className="text-xs text-muted line-through">
                                {formatPrice(regularTotal)}
                              </span>
                            )}

                          </div>

                          <span className="mt-1 block text-[10px] text-muted">
                            {ar ? "الدفع عند الاستلام" : "Cash on delivery"}
                          </span>

                        </div>

                        <Link
                          href={`/products/${bundle.slug}`}
                          aria-label={ar ? `عرض ${localized(bundle, "name", locale)}` : `View ${localized(bundle, "name", locale)}`}
                          className="group/btn inline-flex shrink-0 items-center gap-2 rounded-full bg-burgundy px-4 py-3 text-[10px] font-bold uppercase tracking-wider text-white transition-all duration-300 hover:bg-primary sm:px-5"
                        >
                          {ar ? "عرض المجموعة" : "View Set"}

                          <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover/btn:translate-x-1 rtl:rotate-180" />
                        </Link>

                      </div>

                    </div>

                  </div>
                </article>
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
              aria-label={ar ? "الباقات السابقة" : "Previous bundles"}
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
              aria-label={ar ? "الباقات التالية" : "Next bundles"}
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
        {/* EXPLORE ALL - CENTERED BETWEEN DIVIDER LINES */}
        {/* ================================================== */}

        <div className="mt-8 flex w-full items-center gap-4">

          <span className="h-px min-w-0 flex-1 bg-primary/30" />

          <Link
            href="/bundles"
            className="group inline-flex shrink-0 items-center gap-2 rounded-full border border-primary/20 bg-burgundy px-6 py-3 text-[10px] font-bold uppercase tracking-wider text-white shadow-sm transition-all duration-300 hover:border-primary hover:bg-primary hover:shadow-md"
          >
            <span>{ar ? "اكتشف جميع الباقات" : "Discover All Bundles"}</span>

            <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1 rtl:rotate-180" />
          </Link>

          <span className="h-px min-w-0 flex-1 bg-primary/30" />

        </div>

      </div>
    </section>
  );
}
