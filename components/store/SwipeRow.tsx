"use client";
import { useRef, useEffect, useState, useCallback } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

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

  const checkScroll = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 8);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 8);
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
    el.scrollBy({ left: dir === "right" ? amount : -amount, behavior: shouldReduce ? "auto" : "smooth" });
  };

  // Drag to scroll
  const dragRef = useRef({ dragging: false, startX: 0, scrollLeft: 0 });
  const onMouseDown = (e: React.MouseEvent) => {
    if (!ref.current) return;
    dragRef.current = { dragging: true, startX: e.pageX, scrollLeft: ref.current.scrollLeft };
    ref.current.style.cursor = "grabbing";
  };
  const onMouseMove = (e: React.MouseEvent) => {
    if (!dragRef.current.dragging || !ref.current) return;
    const dx = e.pageX - dragRef.current.startX;
    ref.current.scrollLeft = dragRef.current.scrollLeft - dx;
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
          aria-label="Scroll left"
          className={cn(
            "absolute left-0 top-1/2 z-10 -translate-y-1/2 -translate-x-3 hidden lg:flex h-9 w-9 items-center justify-center rounded-full bg-surface border border-line shadow-md transition-opacity",
            canScrollLeft ? "opacity-100" : "opacity-0 pointer-events-none"
          )}
        >
          <ChevronLeft className="h-4 w-4 text-ink" />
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
          "[mask-image:linear-gradient(to_right,transparent,black_5%,black_95%,transparent)]",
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
          aria-label="Scroll right"
          className={cn(
            "absolute right-0 top-1/2 z-10 -translate-y-1/2 translate-x-3 hidden lg:flex h-9 w-9 items-center justify-center rounded-full bg-surface border border-line shadow-md transition-opacity",
            canScrollRight ? "opacity-100" : "opacity-0 pointer-events-none"
          )}
        >
          <ChevronRight className="h-4 w-4 text-ink" />
        </button>
      )}
    </div>
  );
}
