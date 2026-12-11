"use client";

import { useEffect, useState } from "react";
import { Link } from "@/i18n/routing";
import { Heart } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useWishlistStore } from "@/lib/wishlist";
import { useLocale } from "next-intl";

export function WishlistIcon() {
  const ar = useLocale() === "ar";
  const [mounted, setMounted] = useState(false);
  const count = useWishlistStore((s) => s.productIds.length);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <Link
      href="/wishlist"
      className="relative p-2.5 transition-colors text-ink/80 hover:text-primary rounded-full hover:bg-blush/50"
      aria-label={ar ? "عرض قائمة المفضلة" : "View Wishlist"}
    >
      <Heart className="h-5 w-5" />
      {mounted && (
        <AnimatePresence>
          {count > 0 && (
            <motion.span
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0 }}
              className="absolute top-1 end-1 flex h-4.5 w-4.5 min-w-[18px] items-center justify-center rounded-full bg-primary text-[10px] font-bold text-white px-1 shadow-sm"
            >
              {count}
            </motion.span>
          )}
        </AnimatePresence>
      )}
    </Link>
  );
}
