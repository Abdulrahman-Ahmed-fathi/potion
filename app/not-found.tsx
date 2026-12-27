"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { getAdminTranslator } from "@/lib/admin-i18n";

export default function NotFound() {
  const path = usePathname();
  const ar = !path.startsWith("/en");
  const t = getAdminTranslator(ar ? "ar" : "en");
  return (
    <html lang={ar ? "ar" : "en"} dir={ar ? "rtl" : "ltr"}>
      <body className="font-sans">
    <div dir={ar ? "rtl" : "ltr"} lang={ar ? "ar" : "en"} className="flex min-h-[70vh] flex-col items-center justify-center bg-canvas px-4 text-center text-ink">
      <p className="text-sm font-bold uppercase tracking-widest text-primary">404</p>
      <h1 className="mt-4 font-sans text-4xl font-bold tracking-tight md:text-5xl">{t("store.errors.notFoundTitle")}</h1>
      <p className="mt-4 max-w-md text-base text-muted">{t("store.errors.notFoundDescription")}</p>
      <Button className="mt-8 rounded-xl bg-primary px-8 py-3 text-white hover:bg-primary-hover" asChild>
        <Link href="/">{t("store.errors.returnHome")}</Link>
      </Button>
    </div>
      </body>
    </html>
  );
}
