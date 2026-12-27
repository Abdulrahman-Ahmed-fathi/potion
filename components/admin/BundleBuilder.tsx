"use client";

import { useMemo, useState } from "react";
import { Plus, Trash2, AlertTriangle, CheckCircle2, Sparkles, Building2, Package } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAdminLocale } from "@/components/admin/AdminLocaleProvider";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  calculateBundlePricing,
  calculateBundleStock,
  validateBundleRules,
  type BundleComponentInput,
} from "@/lib/bundle";

export interface BundleItemState {
  variantId: string;
  quantity: number;
  productName: string;
  variantSize: string;
  regularPrice: number;
  stock: number;
  brandId: string | null;
  brandName?: string;
  isOwnBrand: boolean;
  productType?: string;
}

export interface AvailableProductVariant {
  variantId: string;
  productId: string;
  productName: string;
  productType: string;
  variantSize: string;
  price: number;
  stock: number;
  brandId: string | null;
  brandName?: string;
  isOwnBrand: boolean;
}

interface BrandOption {
  id: string;
  name: string;
  isOwn: boolean;
}

interface BundleBuilderProps {
  bundlePrice: number;
  onBundlePriceChange: (price: number) => void;
  items: BundleItemState[];
  onItemsChange: (items: BundleItemState[]) => void;
  availableVariants: AvailableProductVariant[];
  brands: BrandOption[];
}

export function BundleBuilder({
  bundlePrice,
  onBundlePriceChange,
  items,
  onItemsChange,
  availableVariants,
  brands,
}: BundleBuilderProps) {
  const { t } = useAdminLocale();
  // Side state: 'own' (POTION house collection) or 'partner'
  const initialSide = items.length > 0 && !items[0].isOwnBrand ? "partner" : "own";
  const [side, setSide] = useState<"own" | "partner">(initialSide);
  const [selectedPartnerBrandId, setSelectedPartnerBrandId] = useState<string>(
    items.length > 0 && !items[0].isOwnBrand ? items[0].brandId || "" : ""
  );

  const [selectedVariantId, setSelectedVariantId] = useState<string>("");
  const [selectedQty, setSelectedQty] = useState<number>(1);
  const [searchQuery, setSearchQuery] = useState<string>("");

  const partnerBrands = useMemo(() => brands.filter((b) => !b.isOwn), [brands]);

  // Filter available variants according to chosen side
  const filteredAvailableVariants = useMemo(() => {
    return availableVariants.filter((v) => {
      // Cannot include bundles inside bundles
      if (v.productType === "BUNDLE") return false;

      // Filter by side
      if (side === "own") {
        if (!v.isOwnBrand) return false;
      } else {
        if (v.isOwnBrand) return false;
        if (selectedPartnerBrandId && v.brandId !== selectedPartnerBrandId) return false;
      }

      // Filter out already added variants
      if (items.some((item) => item.variantId === v.variantId)) return false;

      // Filter by search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchName = v.productName.toLowerCase().includes(q);
        const matchSize = v.variantSize.toLowerCase().includes(q);
        const matchBrand = (v.brandName || "").toLowerCase().includes(q);
        if (!matchName && !matchSize && !matchBrand) return false;
      }

      return true;
    });
  }, [availableVariants, side, selectedPartnerBrandId, items, searchQuery]);

  // Live bundle calculations
  const componentsForCalc = useMemo(() => {
    return items.map((item) => ({
      variantId: item.variantId,
      price: item.regularPrice,
      quantity: item.quantity,
      stock: item.stock,
      name: item.productName,
      size: item.variantSize,
      product: {
        type: item.productType || "PERFUME",
        brandId: item.brandId,
        brand: { isOwn: item.isOwnBrand },
      },
    }));
  }, [items]);

  const pricing = useMemo(() => {
    return calculateBundlePricing(componentsForCalc, bundlePrice);
  }, [componentsForCalc, bundlePrice]);

  const derivedStock = useMemo(() => {
    return calculateBundleStock(componentsForCalc);
  }, [componentsForCalc]);

  const validation = useMemo(() => {
    return validateBundleRules(componentsForCalc as BundleComponentInput[], bundlePrice);
  }, [componentsForCalc, bundlePrice]);

  const handleSideChange = (newSide: "own" | "partner") => {
    if (items.length > 0 && newSide !== side) {
      if (
        !confirm(
          "Changing the bundle type will clear the currently selected component items. Do you want to proceed?"
        )
      ) {
        return;
      }
      onItemsChange([]);
    }
    setSide(newSide);
    if (newSide === "partner" && !selectedPartnerBrandId && partnerBrands.length > 0) {
      setSelectedPartnerBrandId(partnerBrands[0].id);
    }
  };

  const handlePartnerBrandChange = (brandId: string) => {
    if (items.length > 0 && brandId !== selectedPartnerBrandId) {
      if (!confirm("Changing partner brand will clear items from the previous brand.")) {
        return;
      }
      onItemsChange([]);
    }
    setSelectedPartnerBrandId(brandId);
  };

  const addItem = () => {
    if (!selectedVariantId) return;
    const variant = availableVariants.find((v) => v.variantId === selectedVariantId);
    if (!variant) return;

    const newItem: BundleItemState = {
      variantId: variant.variantId,
      quantity: Math.max(1, selectedQty),
      productName: variant.productName,
      variantSize: variant.variantSize,
      regularPrice: variant.price,
      stock: variant.stock,
      brandId: variant.brandId,
      brandName: variant.brandName,
      isOwnBrand: variant.isOwnBrand,
      productType: variant.productType,
    };

    onItemsChange([...items, newItem]);
    setSelectedVariantId("");
    setSelectedQty(1);
    setSearchQuery("");
  };

  const updateItemQty = (variantId: string, newQty: number) => {
    const qty = Math.max(1, newQty);
    onItemsChange(
      items.map((item) => (item.variantId === variantId ? { ...item, quantity: qty } : item))
    );
  };

  const removeItem = (variantId: string) => {
    onItemsChange(items.filter((item) => item.variantId !== variantId));
  };

  return (
    <div className="space-y-6">
      {/* 1. Choose Side (POTION vs Partner) */}
      <div className="rounded-2xl border border-line bg-canvas/20 p-5 space-y-4">
        <div>
          <Label className="text-sm font-semibold text-black">Bundle Product Origin (Choose Side)</Label>
          <p className="text-xs text-black/60 mt-0.5">
            Server rule: Bundles cannot mix POTION own-line with partner brands, or mix two partner brands.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => handleSideChange("own")}
            className={`flex items-center gap-3 p-4 rounded-xl border text-start transition-all ${
              side === "own"
                ? "border-line bg-white shadow-luxury-sm ring-1 ring-gold"
                : "border-line bg-white/60 hover:bg-white"
            }`}
          >
            <div
              className={`h-9 w-9 rounded-lg flex items-center justify-center ${
                side === "own" ? "bg-primary text-primary" : "bg-blush/40 text-black/40"
              }`}
            >
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-black">{t("admin.crud.potionOwnLine")}</p>
              <p className="text-xs text-black/60">{t("admin.crud.potionOwnLineHelp")}</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => handleSideChange("partner")}
            className={`flex items-center gap-3 p-4 rounded-xl border text-start transition-all ${
              side === "partner"
                ? "border-line bg-white shadow-luxury-sm ring-1 ring-gold"
                : "border-line bg-white/60 hover:bg-white"
            }`}
          >
            <div
              className={`h-9 w-9 rounded-lg flex items-center justify-center ${
                side === "partner" ? "bg-primary text-primary" : "bg-blush/40 text-black/40"
              }`}
            >
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-black">{t("admin.crud.partnerBrand")}</p>
              <p className="text-xs text-black/60">{t("admin.crud.partnerBrandHelp")}</p>
            </div>
          </button>
        </div>

        {side === "partner" && (
          <div className="pt-2">
            <Label className="text-xs font-semibold text-black">{t("admin.crud.selectPartner")}</Label>
            <Select value={selectedPartnerBrandId} onValueChange={handlePartnerBrandChange}>
              <SelectTrigger className="mt-1 bg-white">
                <SelectValue placeholder={t("admin.ui.placeholders.chooseBrand")} />
              </SelectTrigger>
              <SelectContent>
                {partnerBrands.map((b) => (
                  <SelectItem key={b.id} value={b.id}>
                    {b.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
      </div>

      {/* 2. Component Picker */}
      <div className="rounded-2xl border border-line bg-white p-5 shadow-luxury-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-black flex items-center gap-2">
              <Package className="h-4 w-4 text-primary" />
              Add Component Products
            </h3>
            <p className="text-xs text-black/50">{t("admin.crud.pickVariants", { brand: side === "own" ? "POTION" : t("admin.crud.partnerBrand") })}</p>
          </div>
          <span className="text-xs font-medium text-black/60">
            {t("admin.crud.selectedLines", { count: items.length })}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-8 space-y-1">
            <Label className="text-xs text-black/70">{t("admin.crud.selectProductSize")}</Label>
            <Select value={selectedVariantId} onValueChange={setSelectedVariantId}>
              <SelectTrigger className="bg-white">
                <SelectValue placeholder={t("admin.ui.placeholders.chooseVariant")} />
              </SelectTrigger>
              <SelectContent className="max-h-64">
                {filteredAvailableVariants.length === 0 ? (
                  <div className="p-3 text-xs text-black/50 text-center">
                    {t("admin.crud.noMatchingProducts")}
                  </div>
                ) : (
                  filteredAvailableVariants.map((v) => (
                    <SelectItem key={v.variantId} value={v.variantId}>
                      {v.productName} ({v.variantSize}) — {v.price} EGP · {v.stock} {t("admin.crud.inStock")}
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          </div>

          <div className="sm:col-span-2 space-y-1">
            <Label className="text-xs text-black/70">{t("admin.crud.qtyBundle")}</Label>
            <Input
              type="number"
              min={1}
              value={selectedQty}
              onChange={(e) => setSelectedQty(Math.max(1, parseInt(e.target.value) || 1))}
              className="text-center"
            />
          </div>

          <div className="sm:col-span-2">
            <Button
              type="button"
              onClick={addItem}
              disabled={!selectedVariantId}
              className="w-full gap-1.5"
            >
              <Plus className="h-4 w-4" /> {t("admin.crud.add")}
            </Button>
          </div>
        </div>
      </div>

      {/* 3. Selected Components List */}
      {items.length > 0 && (
        <div className="rounded-2xl border border-line bg-white overflow-hidden shadow-luxury-sm">
          <div className="p-4 bg-canvas/30 border-b border-line flex items-center justify-between">
            <span className="text-xs font-bold text-black uppercase tracking-wider">
              {t("admin.crud.breakdown", { count: items.length })}
            </span>
            <div className="flex items-center gap-2">
              <span className="text-xs text-black/60">{t("admin.crud.derivedStock")}</span>
              <span
                className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                  derivedStock > 0 ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-700"
                }`}
              >
                {t("admin.crud.bundleCount", { count: derivedStock })}
              </span>
            </div>
          </div>

          <div className="divide-y divide-cream-dark/60">
            {pricing.lines.map((line, idx) => {
              const item = items.find((it) => it.variantId === line.variantId) || items[idx];
              return (
                <div key={line.variantId || idx} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <p className="text-sm font-semibold text-black">
                      {line.name || item?.productName}
                      <span className="ms-2 text-xs text-black/50 font-normal">
                        ({line.size || item?.variantSize})
                      </span>
                    </p>
                    <p className="text-xs text-black/50">
                      {t("admin.crud.regularPriceLine", { price: line.regularPrice, quantity: line.quantity, total: line.regularTotal })}
                    </p>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4">
                    <div className="text-end">
                      <p className="text-xs font-bold text-primary">
                        {t("admin.crud.effectivePrice", { price: line.effectiveUnitPrice })}
                      </p>
                      <p className="text-[11px] text-black/50">
                        {t("admin.crud.lineTotal", { total: line.effectiveLineTotal })}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <Input
                        type="number"
                        min={1}
                        value={item?.quantity || 1}
                        onChange={(e) =>
                          updateItemQty(line.variantId, parseInt(e.target.value) || 1)
                        }
                        className="w-16 h-8 text-center text-xs"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeItem(line.variantId)}
                        className="h-8 w-8 p-0 text-red-500 hover:text-red-700 hover:bg-red-50"
                        title={t("admin.crud.removeBundle")}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 4. Single Bundle Price & Live Math Preview */}
      <div className="rounded-2xl border border-line bg-white p-6 shadow-luxury space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
          <div className="space-y-2">
            <Label htmlFor="bundle-price-input" className="text-sm font-bold text-black">
              {t("admin.crud.singleBundlePrice")}
            </Label>
            <div className="relative">
              <Input
                id="bundle-price-input"
                type="number"
                min={1}
                step={0.5}
                placeholder="e.g. 799"
                value={bundlePrice || ""}
                onChange={(e) => onBundlePriceChange(parseFloat(e.target.value) || 0)}
                className="text-lg font-bold pe-12"
              />
              <span className="absolute end-3 top-2.5 text-xs font-semibold text-black/50">
                EGP
              </span>
            </div>
            <p className="text-xs text-black/50">
              One price for the whole bundle. Stored on the default variant.
            </p>
          </div>

          <div className="rounded-xl border border-line bg-canvas/30 p-4 space-y-1">
            <p className="text-xs text-black/50">{t("admin.crud.regularComponentTotal")}</p>
            <p className="text-xl font-bold line-through text-black/60">
              {pricing.regularTotal} EGP
            </p>
            <p className="text-xs text-black/50">{t("admin.crud.componentTotalHelp")}</p>
          </div>

          <div className="rounded-xl border border-line/30 bg-primary/5 p-4 space-y-1">
            <p className="text-xs text-primary/70 font-semibold">{t("admin.crud.customerSavings")}</p>
            <div className="flex items-baseline gap-2">
              <p className="text-xl font-extrabold text-primary">
                {pricing.savingsAmount} EGP
              </p>
              <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-primary text-primary">
                {t("admin.crud.savePercent", { percent: pricing.savingsPercent })}
              </span>
            </div>
            <p className="text-xs text-primary/60">
              {t("admin.crud.lowerThanRegular")}
            </p>
          </div>
        </div>

        {/* Live Validation Alert */}
        {!validation.valid && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-700 flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 text-red-600" />
            <span>{validation.error}</span>
          </div>
        )}

        {validation.valid && items.length >= 2 && bundlePrice > 0 && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>
              Valid bundle! Regular total {pricing.regularTotal} EGP → Bundle price {bundlePrice} EGP (saving {pricing.savingsAmount} EGP).
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

