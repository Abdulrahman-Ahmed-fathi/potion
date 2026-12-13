"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { RotateCcw } from "lucide-react";
import { Link } from "@/i18n/routing";
import { useLocale } from "next-intl";

export default function BundlesError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const ar = useLocale() === "ar";
  useEffect(() => {
    console.error("Bundles error boundary caught:", error);
  }, [error]);

  return (
    <div className="mx-auto max-w-container px-4 py-20 text-center lg:px-8">
      <div className="mx-auto max-w-md rounded-2xl border border-line bg-surface p-8 shadow-luxury-sm">
        <h2 className="font-sans font-bold text-2xl text-ink">{ar ? "تعذر تحميل الباقات" : "Unable to load bundles"}</h2>
        <p className="mt-2 text-sm text-muted">
          {ar ? "حدث خطأ أثناء تحميل المجموعات المختارة. يرجى المحاولة مرة أخرى." : "Something went wrong while retrieving our curated sets. Please try again."}
        </p>
        <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Button
            onClick={() => reset()}
            className="w-full sm:w-auto rounded-xl bg-primary text-white hover:bg-primary-hover px-6"
          >
            <RotateCcw className="me-2 h-4 w-4" /> {ar ? "حاول مرة أخرى" : "Try Again"}
          </Button>
          <Link href="/products">
            <Button variant="outline" className="w-full sm:w-auto rounded-xl border-line text-ink hover:bg-blush/30 px-6">
              {ar ? "تصفح المنتجات" : "Explore Products"}
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
