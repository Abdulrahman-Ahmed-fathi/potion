"use client";

import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  MoveUpRight,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type DirectionalArrowVariant =
  | "prev"
  | "next"
  | "chevron-prev"
  | "chevron-next"
  | "up-right"
  | "move-up-right";

export type DirectionalHoverShift =
  | "none"
  | "group"
  | "group-btn"
  | "group-button"
  | "up-end";

interface DirectionalArrowProps {
  variant?: DirectionalArrowVariant;
  hoverShift?: DirectionalHoverShift;
  className?: string;
  "aria-hidden"?: boolean;
}

const ICONS: Record<DirectionalArrowVariant, typeof ArrowRight> = {
  prev: ArrowLeft,
  next: ArrowRight,
  "chevron-prev": ChevronLeft,
  "chevron-next": ChevronRight,
  "up-right": ArrowUpRight,
  "move-up-right": MoveUpRight,
};

const HOVER_CLASSES: Record<DirectionalHoverShift, string> = {
  none: "",
  group: "transition-transform duration-300 group-hover:translate-x-1 rtl:group-hover:-translate-x-1",
  "group-btn":
    "transition-transform duration-300 group-hover/btn:translate-x-1 rtl:group-hover/btn:-translate-x-1",
  "group-button":
    "transition-transform duration-300 group-hover/button:translate-x-0.5 rtl:group-hover/button:-translate-x-0.5",
  "up-end":
    "transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5",
};

/**
 * Renders a single directional icon and mirrors it horizontally in RTL via `rtl:-scale-x-100`.
 * Never swap ArrowLeft/ArrowRight in JS or combine with `rtl:rotate-180`.
 */
export function DirectionalArrow({
  variant = "next",
  hoverShift = "none",
  className,
  "aria-hidden": ariaHidden = true,
}: DirectionalArrowProps) {
  const Icon = ICONS[variant];
  return (
    <Icon
      aria-hidden={ariaHidden}
      className={cn("rtl:-scale-x-100", HOVER_CLASSES[hoverShift], className)}
    />
  );
}
