"use client";
import { useRef, useEffect, useState, useCallback } from "react";
import { DirectionalArrow } from "@/components/ui/DirectionalArrow";
import { useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";
import { useLocale } from "next-intl";

interface SwipeRowProps {
  children: React.ReactNode;
  label: string; // aria-label for the region
  arrowsOnDesktop?: boolean;
  className?: string;
}

export function SwipeRow({ children, label, arrowsOnDesktop = true, className }: SwipeRowProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const shouldReduce = useReducedMotion();
  const ar = useLocale() === "ar";

  const checkScroll = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const rtl = getComputedStyle(el).direction === "rtl";
    const viewport = el.getBoundingClientRect();
    const first = el.firstElementChild?.firstElementChild?.getBoundingClientRect();
    const last = el.firstElementChild?.lastElementChild?.getBoundingClientRect();
    if (!first || !last) return;
    setCanScrollLeft(rtl ? first.right > viewport.right + 8 : first.left < viewport.left - 8);
    setCanScrollRight(rtl ? last.left < viewport.left - 8 : last.right > viewport.right + 8);
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    checkScroll();
    el.addEventListener("scroll", checkScroll, { passive: true });
    const ro = new ResizeObserver(checkScroll);
    ro.observe(el);
    return () => { el.removeEventListener("scroll", checkScroll); ro.disconnect(); };
  }, [checkScroll]);

  const scroll = (dir: "left" | "right") => {
    const el = ref.current;
    if (!el) return;
    const amount = el.clientWidth * 0.8;
    const rtl = getComputedStyle(el).direction === "rtl";
    const inlineEnd = (dir === "right" ? 1 : -1) * (rtl ? -1 : 1);
    el.scrollBy({ left: inlineEnd * amount, behavior: shouldReduce ? "auto" : "smooth" });
  };

  // Drag to scroll
  const dragRef = useRef({ dragging: false, startX: 0, scrollLeft: 0, isRTL: false });
  const onMouseDown = (e: React.MouseEvent) => {
    if (!ref.current) return;
    dragRef.current = {
      dragging: true,
      startX: e.pageX,
      scrollLeft: ref.current.scrollLeft,
      isRTL: getComputedStyle(ref.current).direction === "rtl",
    };
    ref.current.style.cursor = "grabbing";
  };
  const onMouseMove = (e: React.MouseEvent) => {
    if (!dragRef.current.dragging || !ref.current) return;
    const dx = e.pageX - dragRef.current.startX;
    ref.current.scrollLeft = dragRef.current.scrollLeft + (dragRef.current.isRTL ? dx : -dx);
  };
  const onMouseUp = () => {
    if (!ref.current) return;
    dragRef.current.dragging = false;
    ref.current.style.cursor = "grab";
  };

  return (
    <div role="region" aria-roledescription="carousel" aria-label={label} className={cn("relative", className)}>
      {/* Left arrow */}
      {arrowsOnDesktop && (
        <button
          type="button"
          onClick={() => scroll("left")}
          aria-label={ar ? "العناصر السابقة" : "Previous items"}
          className={cn(
            "absolute start-0 top-1/2 z-10 -translate-y-1/2 ltr:-translate-x-3 rtl:translate-x-3 hidden lg:flex h-9 w-9 items-center justify-center rounded-full bg-surface border border-line shadow-md transition-opacity",
            canScrollLeft ? "opacity-100" : "opacity-0 pointer-events-none"
          )}
        >
          <DirectionalArrow variant="chevron-prev" className="h-4 w-4 text-ink" />
        </button>
      )}

      {/* Scroll container with edge fade */}
      <div
        ref={ref}
        onMouseDown={onMouseDown}
        onMouseMove={onMouseMove}
        onMouseUp={onMouseUp}
        onMouseLeave={onMouseUp}
        className={cn(
          "overflow-x-auto scrollbar-none",
          "[mask-image:linear-gradient(to_right,transparent,black_5%,black_95%,transparent)] rtl:[mask-image:linear-gradient(to_left,transparent,black_5%,black_95%,transparent)]",
          "lg:cursor-grab"
        )}
        style={{ scrollSnapType: "x mandatory", WebkitOverflowScrolling: "touch" }}
      >
        <ul
          role="list"
          className="flex gap-4 pb-2 px-[2%]"
          style={{ listStyle: "none", padding: "0 2% 8px" }}
        >
          {children}
        </ul>
      </div>

      {/* Right arrow */}
      {arrowsOnDesktop && (
        <button
          type="button"
          onClick={() => scroll("right")}
          aria-label={ar ? "العناصر التالية" : "Next items"}
          className={cn(
            "absolute end-0 top-1/2 z-10 -translate-y-1/2 ltr:translate-x-3 rtl:-translate-x-3 hidden lg:flex h-9 w-9 items-center justify-center rounded-full bg-surface border border-line shadow-md transition-opacity",
            canScrollRight ? "opacity-100" : "opacity-0 pointer-events-none"
          )}
        >
          <DirectionalArrow variant="chevron-next" className="h-4 w-4 text-ink" />
        </button>
      )}
    </div>
  );
}
