"use client";

import { Layers, Plus, Trash2, CalendarClock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  BundleBuilder,
  type BundleItemState,
  type AvailableProductVariant,
} from "@/components/admin/BundleBuilder";
import type { ProductType } from "@/lib/validations";
import { useAdminLocale } from "@/components/admin/AdminLocaleProvider";

export interface VariantInput {
  id?: string;
  initialStock?: number;
  size: string;
  price: number;
  stock: number;
  isDefault: boolean;
}

interface BrandOption {
  id: string;
  name: string;
  isOwn: boolean;
}

interface ProductVariantsStepProps {
  visible: boolean;
  productType: ProductType;
  variants: VariantInput[];
  lowStockThreshold: number;
  onLowStockThresholdChange: (val: number) => void;
  onAddVariant: () => void;
  onRemoveVariant: (index: number) => void;
  onUpdateVariant: (index: number, patch: Partial<VariantInput>) => void;
  bundlePrice: number;
  onBundlePriceChange: (price: number) => void;
  bundleItems: BundleItemState[];
  onBundleItemsChange: (items: BundleItemState[]) => void;
  availableVariants: AvailableProductVariant[];
  brands: BrandOption[];
  startsAt: string;
  endsAt: string;
  onStartsAtChange: (val: string) => void;
  onEndsAtChange: (val: string) => void;
}

export function ProductVariantsStep({
  visible,
  productType,
  variants,
  lowStockThreshold,
  onLowStockThresholdChange,
  onAddVariant,
  onRemoveVariant,
  onUpdateVariant,
  bundlePrice,
  onBundlePriceChange,
  bundleItems,
  onBundleItemsChange,
  availableVariants,
  brands,
  startsAt,
  endsAt,
  onStartsAtChange,
  onEndsAtChange,
}: ProductVariantsStepProps) {
  const { t } = useAdminLocale();
  return (
    <div className={visible ? "space-y-6" : "hidden"}>
      {productType === "BUNDLE" ? (
        <div className="space-y-6">
          <BundleBuilder
            bundlePrice={bundlePrice}
            onBundlePriceChange={onBundlePriceChange}
            items={bundleItems}
            onItemsChange={onBundleItemsChange}
            availableVariants={availableVariants}
            brands={brands}
          />

          <div className="rounded-2xl border border-line bg-white p-6 shadow-luxury space-y-4">
            <div className="flex items-center gap-2 border-b border-line pb-3">
              <CalendarClock className="h-5 w-5 text-primary" />
              <div>
                <h3 className="text-sm font-bold text-ink">
                  {t("admin.crud.scheduleOptional")}
                </h3>
                <p className="text-xs text-black/60">
                {t("admin.crud.scheduleHelp")}
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="bundle-starts-at">{t("admin.crud.startDate")}</Label>
                <Input
                  id="bundle-starts-at"
                  type="datetime-local"
                  value={startsAt}
                  onChange={(e) => onStartsAtChange(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="bundle-ends-at">{t("admin.crud.endDate")}</Label>
                <Input
                  id="bundle-ends-at"
                  type="datetime-local"
                  value={endsAt}
                  onChange={(e) => onEndsAtChange(e.target.value)}
                />
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-line bg-white p-6 shadow-luxury space-y-6">
          <div className="border-b border-line pb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-black font-sans flex items-center gap-2">
                <Layers className="h-5 w-5 text-primary" />
                {t("admin.crud.variantsStep")}
              </h2>
              <p className="text-xs text-black/60 mt-0.5">
                {t("admin.crud.variantsHelp")}
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onAddVariant}
              className="gap-1.5"
            >
              <Plus className="h-4 w-4" /> {t("admin.crud.addSize")}
            </Button>
          </div>

          <div className="max-w-xs space-y-1.5">
            <Label htmlFor="low-stock-threshold">{t("admin.crud.stockThreshold")}</Label>
            <Input
              id="low-stock-threshold"
              type="number"
              min={0}
              value={lowStockThreshold}
              onChange={(e) =>
                onLowStockThresholdChange(Math.max(0, parseInt(e.target.value, 10) || 0))
              }
            />
            <p className="text-black/50 text-caption">
              Products at or under this count appear in the Dashboard Low Stock Alerts card (default: 3).
            </p>
          </div>

          <div className="space-y-3">
            {variants.map((v, idx) => (
              <div
                key={idx}
                className="p-4 rounded-xl border border-line bg-canvas/20 grid grid-cols-1 sm:grid-cols-12 gap-3 items-center"
              >
                <div className="sm:col-span-4 space-y-1">
                  <Label className="text-xs text-black/70">Size / Volume *</Label>
                  <Input
                    value={v.size}
                    onChange={(e) => onUpdateVariant(idx, { size: e.target.value })}
                    placeholder={t("admin.ui.placeholders.variantSize")}
                  />
                </div>

                <div className="sm:col-span-3 space-y-1">
                  <Label className="text-xs text-black/70">Price (EGP) *</Label>
                  <Input
                    type="number"
                    min={1}
                    step={0.5}
                    value={v.price || ""}
                    onChange={(e) =>
                      onUpdateVariant(idx, { price: parseFloat(e.target.value) || 0 })
                    }
                    placeholder={t("admin.ui.placeholders.price")}
                  />
                </div>

                <div className="sm:col-span-2 space-y-1">
                  <Label className="text-xs text-black/70">Stock *</Label>
                  <Input
                    type="number"
                    min={0}
                    value={v.stock}
                    onChange={(e) =>
                      onUpdateVariant(idx, { stock: parseInt(e.target.value, 10) || 0 })
                    }
                    placeholder={t("admin.ui.placeholders.stock")}
                  />
                </div>

                <div className="sm:col-span-2 flex items-center gap-2 pt-4 sm:pt-0">
                  <Switch
                    id={`default-${idx}`}
                    checked={v.isDefault}
                    onCheckedChange={(checked) => {
                      if (checked) onUpdateVariant(idx, { isDefault: true });
                    }}
                  />
                  <Label htmlFor={`default-${idx}`} className="text-xs cursor-pointer text-black/70">
                    Default
                  </Label>
                </div>

                <div className="sm:col-span-1 flex justify-end pt-4 sm:pt-0">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => onRemoveVariant(idx)}
                    disabled={variants.length <= 1}
                    className="h-8 w-8 p-0 text-red-500 hover:text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
