"use client";

import { Link } from "@/i18n/routing";
import { Button } from "@/components/ui/button";
import { useLocale } from "next-intl";

export default function ProductNotFound() {
  const ar = useLocale() === "ar";
  return (
    <div dir={ar ? "rtl" : "ltr"} className="flex min-h-[50vh] flex-col items-center justify-center px-4 text-center">
      <h1 className="font-sans text-3xl font-bold text-ink">{ar ? "المنتج غير موجود" : "Product Not Found"}</h1>
      <p className="mt-4 text-muted text-base">
        {ar ? "قد لا يكون هذا المنتج متاحًا بعد الآن." : "This product may no longer be available."}
      </p>
      <Button className="mt-6 rounded-xl bg-primary text-white hover:bg-primary-hover px-6" asChild>
        <Link href="/products">{ar ? "تصفح كل المنتجات" : "Browse all products"}</Link>
      </Button>
    </div>
  );
}
