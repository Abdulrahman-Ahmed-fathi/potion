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

interface OrderFiltersProps {
  statusCounts: Record<string, number>;
  totalOrders: number;
}

const TABS = [
  { key: "NEEDS_CONFIRMATION", label: "Needs Confirmation", countKey: "NEEDS_CONFIRMATION" },
  { key: "ALL", label: "All Orders", countKey: "ALL" },
  { key: "CONFIRMED", label: "Confirmed", countKey: "CONFIRMED" },
  { key: "PROCESSING", label: "Processing", countKey: "PROCESSING" },
  { key: "SHIPPED", label: "Shipped", countKey: "SHIPPED" },
  { key: "DELIVERED", label: "Delivered", countKey: "DELIVERED" },
  { key: "CANCELLED", label: "Cancelled", countKey: "CANCELLED" },
];

export function OrderFilters({ statusCounts }: OrderFiltersProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const currentQ = searchParams.get("q") || "";
  const currentGov = searchParams.get("governorate") || "ALL";
  const currentSort = searchParams.get("sort") || "createdAt_desc";

  const updateFilters = useCallback(
    (updates: Record<string, string | null>) => {
      const params = new URLSearchParams(searchParams.toString());
      Object.entries(updates).forEach(([key, value]) => {
        if (value === null || value === "" || value === "ALL") {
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
    updateFilters({ status: key === "NEEDS_CONFIRMATION" ? null : key });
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
  exportParams.delete("page");
  exportParams.delete("limit");
  const exportUrl = `/api/admin/orders/export?${exportParams.toString()}`;

  const hasActiveFilters =
    searchParams.has("q") ||
    searchParams.has("governorate") ||
    searchParams.has("from") ||
    searchParams.has("to") ||
    (searchParams.get("status") && searchParams.get("status") !== "NEEDS_CONFIRMATION");

  return (
    <div className="space-y-4">
      {/* Status tabs */}
      <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none">
        {TABS.map((tab) => {
          const isActive =
            (tab.key === "NEEDS_CONFIRMATION" && (!searchParams.get("status") || searchParams.get("status") === "NEEDS_CONFIRMATION")) ||
            searchParams.get("status") === tab.key;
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
              <span>{tab.label}</span>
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
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
            <Input
              type="search"
              placeholder="Search by order #, customer, phone..."
              defaultValue={currentQ}
              onChange={handleSearchChange}
              className="pl-10 h-10 rounded-xl border-line bg-surface focus:border-primary"
            />
          </div>

          {/* Governorate select */}
          <Select value={currentGov} onValueChange={handleGovChange}>
            <SelectTrigger className="w-full sm:w-44 h-10 rounded-xl border-line bg-surface">
              <SelectValue placeholder="All Governorates" />
            </SelectTrigger>
            <SelectContent className="max-h-60 rounded-xl border-line bg-surface">
              <SelectItem value="ALL">All Governorates</SelectItem>
              {EGYPTIAN_GOVERNORATES.map((gov) => (
                <SelectItem key={gov} value={gov}>
                  {gov}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Sort select */}
          <Select value={currentSort} onValueChange={handleSortChange}>
            <SelectTrigger className="w-full sm:w-40 h-10 rounded-xl border-line bg-surface">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent className="rounded-xl border-line bg-surface">
              <SelectItem value="createdAt_desc">Newest First</SelectItem>
              <SelectItem value="createdAt_asc">Oldest First</SelectItem>
              <SelectItem value="total_desc">Highest Amount</SelectItem>
              <SelectItem value="total_asc">Lowest Amount</SelectItem>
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
              <RotateCcw className="h-4 w-4 mr-1.5" />
              Reset
            </Button>
          )}
        </div>

        {/* Export CSV link */}
        <div className="flex items-center gap-2">
          {isPending && (
            <span className="text-xs text-muted animate-pulse">Updating...</span>
          )}
          <Button
            asChild
            variant="outline"
            size="sm"
            className="h-10 rounded-xl border-line hover:border-primary hover:bg-blush/30"
          >
            <a href={exportUrl} download>
              <Download className="h-4 w-4 mr-2 text-primary" />
              Export CSV
            </a>
          </Button>
        </div>
      </div>
    </div>
  );
}
