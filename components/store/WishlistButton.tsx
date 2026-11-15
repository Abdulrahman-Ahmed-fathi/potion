"use client";

import { Heart } from "lucide-react";
import { useWishlistStore } from "@/lib/wishlist";
import { cn } from "@/lib/utils";
import { useHydrated } from "@/lib/use-hydrated";

interface WishlistButtonProps {
  productId: string;
  className?: string;
  size?: "sm" | "md";
}

export function WishlistButton({ productId, className, size = "sm" }: WishlistButtonProps) {
  const hydrated = useHydrated();
  // Before hydration the server HTML has no wishlist data: render "not saved".
  const inWishlist = useWishlistStore((s) => s.has(productId)) && hydrated;
  const toggle = useWishlistStore((s) => s.toggle);

  const iconSize = size === "sm" ? "h-4 w-4" : "h-5 w-5";
  const padding = size === "sm" ? "p-1.5" : "p-2.5";

  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggle(productId);
      }}
      className={cn(
        "rounded-full bg-white/90 shadow-sm backdrop-blur-sm transition-colors hover:bg-white",
        padding,
        className
      )}
      aria-label={inWishlist ? "Remove from wishlist" : "Add to wishlist"}
      aria-pressed={inWishlist}
    >
      <Heart
        className={cn(
          iconSize,
          inWishlist ? "fill-brown text-primary" : "text-black/60"
        )}
      />
    </button>
  );
}