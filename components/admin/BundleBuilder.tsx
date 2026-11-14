"use client";

import { useMemo, useState } from "react";
import { Plus, Trash2, AlertTriangle, CheckCircle2, Sparkles, Building2, Package } from "lucide-react";
import { Button } from "@/components/ui/button";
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
      <div className="rounded-2xl border border-cream-dark bg-cream/20 p-5 space-y-4">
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
            className={`flex items-center gap-3 p-4 rounded-xl border text-left transition-all ${
              side === "own"
                ? "border-gold bg-white shadow-luxury-sm ring-1 ring-gold"
                : "border-cream-dark bg-white/60 hover:bg-white"
            }`}
          >
            <div
              className={`h-9 w-9 rounded-lg flex items-center justify-center ${
                side === "own" ? "bg-gold text-brown" : "bg-cream-dark/40 text-black/40"
              }`}
            >
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-black">POTION Own Line</p>
              <p className="text-xs text-black/60">Bundle products manufactured by POTION</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => handleSideChange("partner")}
            className={`flex items-center gap-3 p-4 rounded-xl border text-left transition-all ${
              side === "partner"
                ? "border-gold bg-white shadow-luxury-sm ring-1 ring-gold"
                : "border-cream-dark bg-white/60 hover:bg-white"
            }`}
          >
            <div
              className={`h-9 w-9 rounded-lg flex items-center justify-center ${
                side === "partner" ? "bg-gold text-brown" : "bg-cream-dark/40 text-black/40"
              }`}
            >
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-black">Original Partner Brand</p>
              <p className="text-xs text-black/60">Bundle products from one selected partner brand</p>
            </div>
          </button>
        </div>

        {side === "partner" && (
          <div className="pt-2">
            <Label className="text-xs font-semibold text-black">Select Partner Brand *</Label>
            <Select value={selectedPartnerBrandId} onValueChange={handlePartnerBrandChange}>
              <SelectTrigger className="mt-1 bg-white">
                <SelectValue placeholder="Choose a partner brand…" />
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
      <div className="rounded-2xl border border-cream-dark bg-white p-5 shadow-luxury-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-black flex items-center gap-2">
              <Package className="h-4 w-4 text-gold" />
              Add Component Products
            </h3>
            <p className="text-xs text-black/50">Pick variants from {side === "own" ? "POTION" : "the selected brand"}</p>
          </div>
          <span className="text-xs font-medium text-black/60">
            {items.length} component line{items.length !== 1 ? "s" : ""} selected
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-8 space-y-1">
            <Label className="text-xs text-black/70">Select Product & Size</Label>
            <Select value={selectedVariantId} onValueChange={setSelectedVariantId}>
              <SelectTrigger className="bg-white">
                <SelectValue placeholder="Choose a product variant…" />
              </SelectTrigger>
              <SelectContent className="max-h-64">
                {filteredAvailableVariants.length === 0 ? (
                  <div className="p-3 text-xs text-black/50 text-center">
                    No matching products available for this side.
                  </div>
                ) : (
                  filteredAvailableVariants.map((v) => (
                    <SelectItem key={v.variantId} value={v.variantId}>
                      {v.productName} ({v.variantSize}) — {v.price} EGP · {v.stock} in stock
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          </div>

          <div className="sm:col-span-2 space-y-1">
            <Label className="text-xs text-black/70">Qty per Bundle</Label>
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
              <Plus className="h-4 w-4" /> Add
            </Button>
          </div>
        </div>
      </div>

      {/* 3. Selected Components List */}
      {items.length > 0 && (
        <div className="rounded-2xl border border-cream-dark bg-white overflow-hidden shadow-luxury-sm">
          <div className="p-4 bg-cream/30 border-b border-cream-dark flex items-center justify-between">
            <span className="text-xs font-bold text-black uppercase tracking-wider">
              Bundle Component Breakdown ({items.length} lines)
            </span>
            <div className="flex items-center gap-2">
              <span className="text-xs text-black/60">Derived Available Stock:</span>
              <span
                className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                  derivedStock > 0 ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-700"
                }`}
              >
                {derivedStock} bundle{derivedStock !== 1 ? "s" : ""}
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
                      <span className="ml-2 text-xs text-black/50 font-normal">
                        ({line.size || item?.variantSize})
                      </span>
                    </p>
                    <p className="text-xs text-black/50">
                      Regular: {line.regularPrice} EGP × {line.quantity} = {line.regularTotal} EGP
                    </p>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4">
                    <div className="text-right">
                      <p className="text-xs font-bold text-brown">
                        Effective: {line.effectiveUnitPrice} EGP each
                      </p>
                      <p className="text-[11px] text-black/50">
                        Line Total: {line.effectiveLineTotal} EGP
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
                        title="Remove from bundle"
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
      <div className="rounded-2xl border border-cream-dark bg-white p-6 shadow-luxury space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
          <div className="space-y-2">
            <Label htmlFor="bundle-price-input" className="text-sm font-bold text-black">
              Single Bundle Price (EGP) *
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
                className="text-lg font-bold pr-12"
              />
              <span className="absolute right-3 top-2.5 text-xs font-semibold text-black/50">
                EGP
              </span>
            </div>
            <p className="text-xs text-black/50">
              One price for the whole bundle. Stored on the default variant.
            </p>
          </div>

          <div className="rounded-xl border border-cream-dark bg-cream/30 p-4 space-y-1">
            <p className="text-xs text-black/50">Regular Component Total</p>
            <p className="text-xl font-bold line-through text-black/60">
              {pricing.regularTotal} EGP
            </p>
            <p className="text-xs text-black/50">Sum of components bought separately</p>
          </div>

          <div className="rounded-xl border border-gold/30 bg-gold/5 p-4 space-y-1">
            <p className="text-xs text-brown/70 font-semibold">Customer Savings</p>
            <div className="flex items-baseline gap-2">
              <p className="text-xl font-extrabold text-brown">
                {pricing.savingsAmount} EGP
              </p>
              <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-gold text-brown">
                Save {pricing.savingsPercent}%
              </span>
            </div>
            <p className="text-xs text-brown/60">
              Guaranteed lower than regular purchase price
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

