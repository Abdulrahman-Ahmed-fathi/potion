"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useTransition } from "react";
import { Search, Download, RotateCcw } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { EGYPTIAN_GOVERNORATES } from "@/lib/validations";
import { cn } from "@/lib/utils";
import { useAdminLocale } from "@/components/admin/AdminLocaleProvider";
import { getGovernorateLabel } from "@/lib/i18n-content";

interface OrderFiltersProps {
  statusCounts: Record<string, number>;
  totalOrders: number;
}

const TABS = [
  { key: "ALL", label: "All Orders", countKey: "ALL" },
  { key: "NEEDS_CONFIRMATION", label: "Requires Confirmation", countKey: "NEEDS_CONFIRMATION" },
  { key: "CONFIRMED", label: "Confirmed", countKey: "CONFIRMED" },
  { key: "PROCESSING", label: "Processing", countKey: "PROCESSING" },
  { key: "SHIPPED", label: "Shipped", countKey: "SHIPPED" },
  { key: "DELIVERED", label: "Delivered", countKey: "DELIVERED" },
  { key: "CANCELLED", label: "Cancelled", countKey: "CANCELLED" },
];

export function OrderFilters({ statusCounts }: OrderFiltersProps) {
  const { t, locale } = useAdminLocale();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const currentQ = searchParams.get("q") || "";
  const currentGov = searchParams.get("governorate") || "ALL";
  const currentSort = searchParams.get("sort") || "createdAt_desc";

  // Default status:
  // Default is "ALL" when this page is opened, UNLESS there are orders requiring confirmation (pending > 0).
  const hasNeedsConfirmation = (statusCounts["NEEDS_CONFIRMATION"] || 0) > 0;
  const defaultStatus = hasNeedsConfirmation ? "NEEDS_CONFIRMATION" : "ALL";
  const statusParam = searchParams.get("status");
  const activeStatus = statusParam ? statusParam.trim().toUpperCase() : defaultStatus;

  const updateFilters = useCallback(
    (updates: Record<string, string | null>) => {
      const params = new URLSearchParams(searchParams.toString());
      Object.entries(updates).forEach(([key, value]) => {
        if (value === null || value === "") {
          params.delete(key);
        } else {
          params.set(key, value);
        }
      });
      // Always reset page to 1 on filter changes
      if (!("page" in updates)) {
        params.delete("page");
      }
      startTransition(() => {
        router.push(`${pathname}?${params.toString()}`);
      });
    },
    [pathname, router, searchParams]
  );

  const handleTabChange = (key: string) => {
    updateFilters({ status: key });
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    updateFilters({ q: e.target.value.trim() || null });
  };

  const handleGovChange = (val: string) => {
    updateFilters({ governorate: val === "ALL" ? null : val });
  };

  const handleSortChange = (val: string) => {
    updateFilters({ sort: val === "createdAt_desc" ? null : val });
  };

  const resetFilters = () => {
    startTransition(() => {
      router.push(pathname);
    });
  };

  // Build export CSV URL with current filters
  const exportParams = new URLSearchParams(searchParams.toString());
  if (!exportParams.has("status")) {
    exportParams.set("status", defaultStatus);
  }
  exportParams.delete("page");
  exportParams.delete("limit");
  const exportUrl = `/api/admin/orders/export?${exportParams.toString()}`;

  const hasActiveFilters =
    Boolean(searchParams.get("q")) ||
    Boolean(searchParams.get("governorate")) ||
    Boolean(searchParams.get("from")) ||
    Boolean(searchParams.get("to")) ||
    Boolean(searchParams.get("sort")) ||
    (searchParams.has("status") && searchParams.get("status")?.toUpperCase() !== defaultStatus);

  return (
    <div className="space-y-4">
      {/* Status tabs */}
      <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none">
        {TABS.map((tab) => {
          const isActive = activeStatus === tab.key;
          const count = statusCounts[tab.countKey] || 0;

          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => handleTabChange(tab.key)}
              className={cn(
                "flex items-center gap-2 whitespace-nowrap rounded-xl px-4 py-2 text-sm font-medium transition-all duration-200 border shrink-0",
                isActive
                  ? "bg-primary text-white border-primary shadow-luxury-sm"
                  : "bg-surface text-ink/80 border-line hover:bg-blush/30 hover:border-primary/40"
              )}
            >
              <span>{tab.key === "ALL" ? (locale === "ar" ? "كل الطلبات" : tab.label) : tab.key === "NEEDS_CONFIRMATION" ? (locale === "ar" ? "بانتظار التأكيد" : tab.label) : locale === "ar" ? t(`admin.orders.status.${tab.key}`) : tab.label}</span>
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 text-xs font-bold",
                  isActive
                    ? "bg-white/20 text-white"
                    : tab.key === "NEEDS_CONFIRMATION" && count > 0
                    ? "bg-primary/15 text-primary font-bold"
                    : "bg-canvas text-muted"
                )}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Filter and search controls bar */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          {/* Search box */}
          <div className="relative flex-1 max-w-md">
            <Search className="absolute start-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
            <Input
              type="search"
              placeholder={t("admin.crud.searchOrders")}
              defaultValue={currentQ}
              onChange={handleSearchChange}
              className="ps-10 h-10 rounded-xl border-line bg-surface focus:border-primary"
            />
          </div>

          {/* Governorate select */}
          <Select value={currentGov} onValueChange={handleGovChange}>
            <SelectTrigger className="w-full sm:w-44 h-10 rounded-xl border-line bg-surface">
              <SelectValue placeholder={t("admin.crud.allGovernorates")} />
            </SelectTrigger>
            <SelectContent className="max-h-60 rounded-xl border-line bg-surface">
              <SelectItem value="ALL">{t("admin.crud.allGovernorates")}</SelectItem>
              {EGYPTIAN_GOVERNORATES.map((gov) => (
                <SelectItem key={gov} value={gov}>
                  {getGovernorateLabel(gov, locale)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Sort select */}
          <Select value={currentSort} onValueChange={handleSortChange}>
            <SelectTrigger className="w-full sm:w-40 h-10 rounded-xl border-line bg-surface">
              <SelectValue placeholder={locale === "ar" ? "ترتيب حسب" : "Sort by"} />
            </SelectTrigger>
            <SelectContent className="rounded-xl border-line bg-surface">
              <SelectItem value="createdAt_desc">{t("admin.crud.newest")}</SelectItem>
              <SelectItem value="createdAt_asc">{t("admin.crud.oldest")}</SelectItem>
              <SelectItem value="total_desc">{t("admin.crud.highest")}</SelectItem>
              <SelectItem value="total_asc">{t("admin.crud.lowest")}</SelectItem>
            </SelectContent>
          </Select>

          {hasActiveFilters && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={resetFilters}
              className="h-10 text-muted hover:text-primary rounded-xl"
            >
              <RotateCcw className="h-4 w-4 me-1.5" />
              {locale === "ar" ? "إعادة ضبط" : "Reset"}
            </Button>
          )}
        </div>

        {/* Export CSV link */}
        <div className="flex items-center gap-2">
          {isPending && (
            <span className="text-xs text-muted animate-pulse">{t("admin.crud.updating")}</span>
          )}
          <Button
            asChild
            variant="outline"
            size="sm"
            className="h-10 rounded-xl border-line hover:border-primary hover:bg-blush/30"
          >
            <a href={exportUrl} download>
              <Download className="h-4 w-4 me-2 text-primary" />
              {locale === "ar" ? "تصدير CSV" : "Export CSV"}
            </a>
          </Button>
        </div>
      </div>
    </div>
  );
}
