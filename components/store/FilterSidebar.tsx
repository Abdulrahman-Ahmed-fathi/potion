"use client";

import { useSearchParams } from "next/navigation";
import { useRouter } from "@/i18n/routing";
import { useCallback, useState, useEffect } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { SlidersHorizontal, X, RotateCcw } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { localized, localizeGender } from "@/lib/i18n-content";

interface Category {
  id: string;
  name: string;
  nameAr?: string | null;
  slug: string;
}

interface BrandOption {
  id: string;
  name: string;
  nameAr?: string | null;
  slug: string;
  isOwn: boolean;
}

interface FilterSidebarProps {
  categories: Category[];
  brands?: BrandOption[];
  maxPrice: number;
}

const PRODUCT_TYPES = [
  { label: "Perfumes", value: "PERFUME" },
  { label: "Skincare", value: "SKINCARE" },
  { label: "Haircare", value: "HAIRCARE" },
  { label: "Body Care", value: "BODYCARE" },
  { label: "Bundles", value: "BUNDLE" },
];

export function FilterSidebar({ categories, brands = [], maxPrice }: FilterSidebarProps) {
  const locale = useLocale();
  const ar = locale === "ar";
  const tFilter = useTranslations("store.filters");
  const router = useRouter();
  const searchParams = useSearchParams();
  const [open, setOpen] = useState(false);
  const [priceRange, setPriceRange] = useState([
    Number(searchParams.get("minPrice") || 0),
    Number(searchParams.get("maxPrice") || maxPrice),
  ]);

  useEffect(() => {
    setPriceRange([
      Number(searchParams.get("minPrice") || 0),
      Number(searchParams.get("maxPrice") || maxPrice),
    ]);
  }, [searchParams, maxPrice]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const updateParams = useCallback(
    (updates: Record<string, string | null>) => {
      const params = new URLSearchParams(searchParams.toString());
      Object.entries(updates).forEach(([key, value]) => {
        if (value === null || value === "") params.delete(key);
        else params.set(key, value);
      });
      router.push(`/products?${params.toString()}`);
    },
    [router, searchParams]
  );

  const selectedTypes = searchParams.get("type")
    ? searchParams.get("type")!.split(",").filter(Boolean)
    : [];

  const selectedBrands = searchParams.get("brand")
    ? searchParams.get("brand")!.split(",").filter(Boolean)
    : [];

  const selectedCategories = searchParams.get("category")
    ? searchParams.get("category")!.split(",").filter(Boolean)
    : [];

  const currentGender = searchParams.get("gender") || "All";
  const currentSort = searchParams.get("sort") || "featured";
  const inStockOnly = searchParams.get("inStock") === "true";

  const genders = ["All", "Men", "Women", "Unisex"];

  const hasActiveFilters =
    selectedTypes.length > 0 ||
    selectedBrands.length > 0 ||
    selectedCategories.length > 0 ||
    currentGender !== "All" ||
    inStockOnly ||
    searchParams.has("minPrice") ||
    searchParams.has("maxPrice");

  const toggleMultiSelect = (
    currentList: string[],
    item: string,
    paramKey: string
  ) => {
    let nextList: string[];
    if (currentList.includes(item)) {
      nextList = currentList.filter((s) => s !== item);
    } else {
      nextList = [...currentList, item];
    }
    updateParams({
      [paramKey]: nextList.length > 0 ? nextList.join(",") : null,
    });
  };

  const content = (
    <div className="space-y-7">
      {/* Product Type Filter */}
      <div>
        <h3 className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-primary">
          {tFilter("productType")}
        </h3>
        <div className="space-y-2.5">
          {PRODUCT_TYPES.map((t) => {
            const isChecked = selectedTypes.includes(t.value);
            return (
              <div key={t.value} className="flex items-center gap-2.5">
                <Checkbox
                  id={`type-${t.value}`}
                  checked={isChecked}
                  onCheckedChange={() => toggleMultiSelect(selectedTypes, t.value, "type")}
                />
                <Label
                  htmlFor={`type-${t.value}`}
                  className="cursor-pointer text-sm font-medium text-stone-700 hover:text-primary transition-colors"
                >
                  {tFilter(`types.${t.value}`)}
                </Label>
              </div>
            );
          })}
        </div>
      </div>

      {/* Brand Filter */}
      {brands.length > 0 && (
        <div className="border-t border-line/60 pt-6">
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-primary">
            {tFilter("brand")}
          </h3>
          <div className="space-y-2.5 max-h-48 overflow-y-auto pe-1">
            {brands.map((b) => {
              const isChecked = selectedBrands.includes(b.slug);
              return (
                <div key={b.id} className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <Checkbox
                      id={`brand-${b.slug}`}
                      checked={isChecked}
                      onCheckedChange={() => toggleMultiSelect(selectedBrands, b.slug, "brand")}
                    />
                    <Label
                      htmlFor={`brand-${b.slug}`}
                      className="cursor-pointer text-sm font-medium text-stone-700 hover:text-primary transition-colors"
                    >
                      {localized(b, "name", locale)}
                    </Label>
                  </div>
                  {b.isOwn && (
                    <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary">
                      {tFilter("house")}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Categories Filter */}
      {categories.length > 0 && (
        <div className="border-t border-line/60 pt-6">
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-primary">
            {tFilter("category")}
          </h3>
          <div className="space-y-2.5 max-h-48 overflow-y-auto pe-1">
            {categories.map((cat) => {
              const isChecked = selectedCategories.includes(cat.slug);
              return (
                <div key={cat.id} className="flex items-center gap-2.5">
                  <Checkbox
                    id={`cat-${cat.slug}`}
                    checked={isChecked}
                    onCheckedChange={() => toggleMultiSelect(selectedCategories, cat.slug, "category")}
                  />
                  <Label
                    htmlFor={`cat-${cat.slug}`}
                    className="cursor-pointer text-sm font-medium text-stone-700 hover:text-primary transition-colors"
                  >
                    {localized(cat, "name", locale)}
                  </Label>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Price Range Filter */}
      <div className="border-t border-line/60 pt-6">
        <h3 className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-primary">
          {tFilter("priceLabel")}
        </h3>
        <Slider
          min={0}
          max={maxPrice}
          step={50}
          value={priceRange}
          onValueChange={setPriceRange}
          onValueCommit={(v) =>
            updateParams({
              minPrice: v[0] > 0 ? String(v[0]) : null,
              maxPrice: v[1] < maxPrice ? String(v[1]) : null,
            })
          }
          className="mb-2"
        />
        <div className="flex justify-between text-xs font-medium text-stone-600">
          <span dir="ltr">{priceRange[0]} {tFilter("currencyShort")}</span>
          <span dir="ltr">{priceRange[1]} {tFilter("currencyShort")}</span>
        </div>
      </div>

      {/* Gender Filter */}
      <div className="border-t border-line/60 pt-6">
        <h3 className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-primary">
          {tFilter("gender")}
        </h3>
        <div className="grid grid-cols-2 gap-1.5">
          {genders.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => updateParams({ gender: g === "All" ? null : g })}
              className={`rounded-lg px-2.5 py-2 text-center text-xs font-medium transition-colors ${
                currentGender === g
                  ? "bg-primary text-white shadow-sm"
                  : "bg-blush/40 text-stone-700 hover:bg-blush/80"
              }`}
            >
              {g === "All" ? tFilter("all") : ar ? localizeGender(g, locale) : g}
            </button>
          ))}
        </div>
      </div>

      {/* Stock Filter */}
      <div className="border-t border-line/60 pt-6">
        <div className="flex items-center gap-2.5">
          <Checkbox
            id="inStockOnly"
            checked={inStockOnly}
            onCheckedChange={(checked) =>
              updateParams({ inStock: checked ? "true" : null })
            }
          />
          <Label
            htmlFor="inStockOnly"
            className="cursor-pointer text-sm font-medium text-stone-700 hover:text-primary transition-colors"
          >
            {tFilter("inStockOnly")}
          </Label>
        </div>
      </div>

      {/* Sort By Filter */}
      <div className="border-t border-line/60 pt-6">
        <h3 className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-primary">
          {tFilter("sortBy")}
        </h3>
        <Select value={currentSort} onValueChange={(v) => updateParams({ sort: v })}>
          <SelectTrigger aria-label={tFilter("sortProductsAria")} className="w-full bg-canvas">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="featured">{tFilter("sortFeatured")}</SelectItem>
            <SelectItem value="newest">{tFilter("sortNewest")}</SelectItem>
            <SelectItem value="price-asc">{tFilter("sortPriceAsc")}</SelectItem>
            <SelectItem value="price-desc">{tFilter("sortPriceDesc")}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {hasActiveFilters && (
        <Button
          variant="outline"
          className="w-full border-line text-stone-600 hover:bg-blush/50"
          onClick={() => router.push("/products")}
        >
          <RotateCcw className="me-2 h-3.5 w-3.5" /> {tFilter("resetFilters")}
        </Button>
      )}
    </div>
  );

  return (
    <>
      <button
        type="button"
        className="mb-4 flex w-full items-center justify-between rounded-xl border border-line bg-canvas p-4 md:hidden shadow-sm"
        onClick={() => setOpen(true)}
      >
        <span className="flex items-center gap-2 text-sm font-medium uppercase tracking-widest text-primary">
          <SlidersHorizontal className="h-4 w-4" /> {tFilter("filtersBtn")} {hasActiveFilters && "•"}
        </span>
        <span className="text-xs text-stone-500">{tFilter("tapToRefine")}</span>
      </button>

      {/* Mobile: fixed overlay sheet */}
      {open && (
        <>
          <div
            className="fixed inset-0 z-50 bg-black/40 md:hidden backdrop-blur-xs"
            onClick={() => setOpen(false)}
          />
          <div
            className="fixed inset-x-0 bottom-0 z-50 max-h-[85vh] overflow-y-auto rounded-t-3xl bg-canvas p-6 shadow-luxury md:hidden"
            role="dialog"
            aria-label={tFilter("filterProductsAria")}
          >
            <div className="mb-6 flex items-center justify-between border-b border-line/60 pb-3">
              <span className="text-sm font-semibold uppercase tracking-widest text-primary">
                {tFilter("filterProducts")}
              </span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-full p-2 -me-1 text-stone-600 hover:bg-blush transition-colors"
                aria-label={tFilter("closeFiltersAria")}
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {content}
            <Button
              className="mt-6 w-full bg-primary text-white hover:bg-primary/90"
              onClick={() => setOpen(false)}
            >
              {tFilter("showResults")}
            </Button>
          </div>
        </>
      )}

      {/* Desktop: always-visible sidebar */}
      <aside className="hidden md:block md:w-64 md:shrink-0 rounded-2xl border border-line/60 bg-canvas/50 p-6">
        {content}
      </aside>
    </>
  );
}
