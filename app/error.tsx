"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { FONT_VARIABLES } from "@/lib/fonts";
import { getAdminTranslator } from "@/lib/admin-i18n";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const pathname = usePathname();
  const locale = pathname?.startsWith("/en") ? "en" : "ar";
  const t = getAdminTranslator(locale);
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang={locale === "ar" ? "ar" : "en"} dir={locale === "ar" ? "rtl" : "ltr"} className={FONT_VARIABLES}>
      <body className="font-sans bg-canvas text-ink antialiased">
        <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 text-center">
          <h1 className="font-sans text-3xl md:text-4xl font-bold text-ink text-heading-tight">
            {t("store.errors.genericTitle")}
          </h1>
          <p className="mt-4 max-w-md text-muted text-base">
            {t("store.errors.genericShortDescription")}
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button
              className="rounded-xl bg-primary text-white hover:bg-primary-hover px-6"
              onClick={() => reset()}
            >
              {t("store.errors.tryAgain")}
            </Button>
            <Button
              variant="outline"
              className="rounded-xl border-primary text-primary hover:bg-primary hover:text-white px-6"
              asChild
            >
              <Link href={locale === "ar" ? "/" : "/en"}>{t("store.errors.returnHome")}</Link>
            </Button>
          </div>
        </div>
      </body>
    </html>
  );
}
