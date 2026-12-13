"use client";

import { useLocale } from "next-intl";
import { Link } from "@/i18n/routing";
import { Button } from "@/components/ui/button";

export default function StoreNotFound() {
  const ar = useLocale() === "ar";

  return (
    <main className="flex min-h-[70vh] flex-col items-center justify-center bg-canvas px-4 text-center text-ink">
      <p className="text-sm font-bold uppercase tracking-widest text-primary">404</p>
      <h1 className="mt-4 font-sans text-4xl font-bold tracking-tight md:text-5xl">
        {ar ? "الصفحة غير موجودة" : "Page Not Found"}
      </h1>
      <p className="mt-4 max-w-md text-base text-muted">
        {ar
          ? "الصفحة التي تبحث عنها غير موجودة أو ربما تم نقلها."
          : "The page you are looking for does not exist or may have been moved."}
      </p>
      <Button className="mt-8 rounded-xl bg-primary px-8 py-3 text-white hover:bg-primary-hover" asChild>
        <Link href="/">{ar ? "العودة للرئيسية" : "Return Home"}</Link>
      </Button>
    </main>
  );
}
