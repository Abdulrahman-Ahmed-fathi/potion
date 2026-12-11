"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { AlertCircle } from "lucide-react";
import { useAdminLocale } from "@/components/admin/AdminLocaleProvider";

export default function AdminBrandsError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const { t } = useAdminLocale();
  useEffect(() => {
    console.error("Admin Brands error:", error);
  }, [error]);

  return (
    <div className="flex min-h-[400px] flex-col items-center justify-center rounded-2xl border border-line bg-surface p-8 text-center shadow-xs">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-600 mb-4">
        <AlertCircle className="h-6 w-6" />
      </div>
      <h2 className="text-xl font-bold text-ink">{t("admin.crud.failedBrands")}</h2>
      <p className="mt-2 text-sm text-muted max-w-md">
        {t("admin.crud.brandLoadError")}
      </p>
      <Button onClick={reset} className="mt-6 rounded-xl bg-primary text-white hover:bg-primary-hover px-6">
        {t("admin.crud.tryAgain")}
      </Button>
    </div>
  );
}
