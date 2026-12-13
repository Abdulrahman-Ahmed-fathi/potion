"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { FONT_VARIABLES } from "@/lib/fonts";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const pathname = usePathname();
  const locale = pathname?.startsWith("/en") ? "en" : "ar";
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang={locale === "ar" ? "ar" : "en"} dir={locale === "ar" ? "rtl" : "ltr"} className={FONT_VARIABLES}>
      <body className="font-sans bg-canvas text-ink antialiased">
        <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 text-center">
          <h1 className="font-sans text-3xl md:text-4xl font-bold text-ink tracking-tight">
            {locale === "ar" ? "حدث خطأ" : "Something went wrong"}
          </h1>
          <p className="mt-4 max-w-md text-muted text-base">
            {locale === "ar" ? "تعذر تحميل الصفحة الآن، يرجى المحاولة مرة أخرى بعد قليل" : "We couldn&apos;t load this page right now. Please try again in a moment."}
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button
              className="rounded-xl bg-primary text-white hover:bg-primary-hover px-6"
              onClick={() => reset()}
            >
              {locale === "ar" ? "حاول مرة أخرى" : "Try again"}
            </Button>
            <Button
              variant="outline"
              className="rounded-xl border-primary text-primary hover:bg-primary hover:text-white px-6"
              asChild
            >
              <Link href={locale === "ar" ? "/" : "/en"}>{locale === "ar" ? "العودة إلى الرئيسية" : "Return Home"}</Link>
            </Button>
          </div>
        </div>
      </body>
    </html>
  );
}
