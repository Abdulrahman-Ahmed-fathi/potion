"use client";

import { Link } from "@/i18n/routing";
import { Button } from "@/components/ui/button";
import { useLocale, useTranslations } from "next-intl";

export default function ProductNotFound() {
  const ar = useLocale() === "ar";
  const t = useTranslations("store.errors");
  return (
    <div dir={ar ? "rtl" : "ltr"} className="flex min-h-[50vh] flex-col items-center justify-center px-4 text-center">
      <h1 className="font-sans text-3xl font-bold text-ink">{t("productNotFoundTitle")}</h1>
      <p className="mt-4 text-muted text-base">
        {t("productNotFoundDescription")}
      </p>
      <Button className="mt-6 rounded-xl bg-primary text-white hover:bg-primary-hover px-6" asChild>
        <Link href="/products">{t("browseAllProducts")}</Link>
      </Button>
    </div>
  );
}
