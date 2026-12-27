"use client";

import { useRef, useState, useEffect, useCallback } from "react";
import { DirectionalArrow } from "@/components/ui/DirectionalArrow";
import { cn } from "@/lib/utils";
import { useLocale } from "next-intl";

interface ProductCarouselProps {
  children: React.ReactNode;
  className?: string;
}

export function ProductCarousel({ children, className }: ProductCarouselProps) {
  const ar = useLocale() === "ar";
  const carouselRef = useRef<HTMLDivElement>(null);
  const [showPreviousArrow, setShowPreviousArrow] = useState(false);
  const [showNextArrow, setShowNextArrow] = useState(false);

  const checkScroll = useCallback(() => {
    const el = carouselRef.current;
    if (!el || !el.firstElementChild || !el.lastElementChild) return;
    const rtl = getComputedStyle(el).direction === "rtl";
    const viewport = el.getBoundingClientRect();
    const first = el.firstElementChild.getBoundingClientRect();
    const last = el.lastElementChild.getBoundingClientRect();
    setShowPreviousArrow(rtl ? first.right > viewport.right + 5 : first.left < viewport.left - 5);
    setShowNextArrow(rtl ? last.left < viewport.left - 5 : last.right > viewport.right + 5);
  }, []);

  useEffect(() => {
    const el = carouselRef.current;
    if (!el) return;

    checkScroll();
    
    el.addEventListener("scroll", checkScroll, { passive: true });
    window.addEventListener("resize", checkScroll);
    
    // Double check after content mounts
    const timer = setTimeout(checkScroll, 500);

    return () => {
      el.removeEventListener("scroll", checkScroll);
      window.removeEventListener("resize", checkScroll);
      clearTimeout(timer);
    };
  }, [children, checkScroll]);

  const scroll = (direction: "previous" | "next") => {
    const el = carouselRef.current;
    if (!el) return;
    const rtl = getComputedStyle(el).direction === "rtl";
    const scrollAmount = el.clientWidth * 0.75 * (rtl ? -1 : 1);
    el.scrollBy({
      left: direction === "previous" ? -scrollAmount : scrollAmount,
      behavior: "smooth",
    });
  };

  return (
    <div className={cn("relative group/carousel w-full", className)}>
      {/* Previous Arrow */}
      <button
        onClick={() => scroll("previous")}
        type="button"
        className={cn(
          "absolute -start-3 top-1/2 z-10 hidden md:flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-line/60 bg-white/95 text-primary shadow-luxury backdrop-blur-sm transition-all duration-300 hover:bg-primary hover:text-white active:scale-95 disabled:pointer-events-none disabled:opacity-0",
          showPreviousArrow ? "opacity-100" : "opacity-0"
        )}
        disabled={!showPreviousArrow}
        aria-label={ar ? "العناصر السابقة" : "Previous items"}
      >
        <DirectionalArrow variant="chevron-prev" className="h-5 w-5" />
      </button>

      {/* Carousel Scroll Area */}
      <div
        ref={carouselRef}
        className="scrollbar-none -mx-4 flex snap-x snap-mandatory gap-5 overflow-x-auto px-4 pb-4 lg:mx-0 lg:px-0 scroll-smooth"
      >
        {children}
      </div>

      {/* Next Arrow */}
      <button
        onClick={() => scroll("next")}
        type="button"
        className={cn(
          "absolute -end-3 top-1/2 z-10 hidden md:flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-line/60 bg-white/95 text-primary shadow-luxury backdrop-blur-sm transition-all duration-300 hover:bg-primary hover:text-white active:scale-95 disabled:pointer-events-none disabled:opacity-0",
          showNextArrow ? "opacity-100" : "opacity-0"
        )}
        disabled={!showNextArrow}
        aria-label={ar ? "العناصر التالية" : "Next items"}
      >
        <DirectionalArrow variant="chevron-next" className="h-5 w-5" />
      </button>
    </div>
  );
}
