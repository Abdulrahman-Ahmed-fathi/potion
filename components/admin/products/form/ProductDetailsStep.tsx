"use client";

import { FileText } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { ProductType } from "@/lib/validations";

interface ProductDetailsStepProps {
  visible: boolean;
  productType: ProductType;
  concentration: string;
  fragranceFamily: string;
  gender: string;
  notes: { top: string; heart: string; base: string };
  skinType: string;
  keyIngredients: string;
  howToUse: string;
  onConcentrationChange: (val: string) => void;
  onFragranceFamilyChange: (val: string) => void;
  onGenderChange: (val: string) => void;
  onNotesChange: (next: { top: string; heart: string; base: string }) => void;
  onSkinTypeChange: (val: string) => void;
  onKeyIngredientsChange: (val: string) => void;
  onHowToUseChange: (val: string) => void;
}

export function ProductDetailsStep({
  visible,
  productType,
  concentration,
  fragranceFamily,
  gender,
  notes,
  skinType,
  keyIngredients,
  howToUse,
  onConcentrationChange,
  onFragranceFamilyChange,
  onGenderChange,
  onNotesChange,
  onSkinTypeChange,
  onKeyIngredientsChange,
  onHowToUseChange,
}: ProductDetailsStepProps) {
  return (
    <div
      className={
        visible
          ? "rounded-2xl border border-line bg-white p-6 shadow-luxury space-y-6"
          : "hidden"
      }
    >
      <div className="border-b border-line pb-4">
        <h2 className="text-lg font-bold text-black font-sans flex items-center gap-2">
          <FileText className="h-5 w-5 text-primary" />
          Step 4: Product Specifications ({productType})
        </h2>
        <p className="text-xs text-black/60 mt-0.5">
          Type-specific attributes displayed on the storefront product page.
        </p>
      </div>

      {productType === "PERFUME" && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="space-y-1.5">
              <Label>Concentration</Label>
              <Input
                value={concentration}
                onChange={(e) => onConcentrationChange(e.target.value)}
                placeholder="e.g. Eau de Parfum, Extrait"
              />
            </div>

            <div className="space-y-1.5">
              <Label>Fragrance Family</Label>
              <Input
                value={fragranceFamily}
                onChange={(e) => onFragranceFamilyChange(e.target.value)}
                placeholder="e.g. Oriental Woody, Citrus Floral"
              />
            </div>

            <div className="space-y-1.5">
              <Label>Gender</Label>
              <Select value={gender} onValueChange={onGenderChange}>
                <SelectTrigger className="bg-white">
                  <SelectValue placeholder="Gender" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Unisex">Unisex</SelectItem>
                  <SelectItem value="Men">Men</SelectItem>
                  <SelectItem value="Women">Women</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="rounded-xl border border-line bg-canvas/20 p-5 space-y-4">
            <Label className="text-sm font-semibold text-black">Fragrance Pyramid Notes</Label>
            <div className="space-y-3">
              <div>
                <Label className="text-xs text-black/70">Top Notes (comma-separated)</Label>
                <Input
                  value={notes.top}
                  onChange={(e) => onNotesChange({ ...notes, top: e.target.value })}
                  placeholder="e.g. Bergamot, Pink Pepper, Saffron"
                  className="mt-1"
                />
              </div>

              <div>
                <Label className="text-xs text-black/70">Heart Notes (comma-separated)</Label>
                <Input
                  value={notes.heart}
                  onChange={(e) => onNotesChange({ ...notes, heart: e.target.value })}
                  placeholder="e.g. Damascus Rose, Oud, Jasmine"
                  className="mt-1"
                />
              </div>

              <div>
                <Label className="text-xs text-black/70">Base Notes (comma-separated)</Label>
                <Input
                  value={notes.base}
                  onChange={(e) => onNotesChange({ ...notes, base: e.target.value })}
                  placeholder="e.g. Amber, Sandalwood, Vanilla, Musk"
                  className="mt-1"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {["SKINCARE", "HAIRCARE", "BODYCARE"].includes(productType) && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-1.5">
              <Label>Target Skin / Hair Type</Label>
              <Input
                value={skinType}
                onChange={(e) => onSkinTypeChange(e.target.value)}
                placeholder="e.g. All skin types, Sensitive, Dry, Color-treated"
              />
            </div>

            <div className="space-y-1.5">
              <Label>Key Ingredients</Label>
              <Input
                value={keyIngredients}
                onChange={(e) => onKeyIngredientsChange(e.target.value)}
                placeholder="e.g. Hyaluronic Acid, Niacinamide, Argan Oil, Shea Butter"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>How To Use / Application Ritual</Label>
            <Textarea
              rows={3}
              value={howToUse}
              onChange={(e) => onHowToUseChange(e.target.value)}
              placeholder="e.g. Apply morning and evening to cleansed skin with gentle upward motions…"
            />
          </div>
        </div>
      )}

      {["BUNDLE", "OTHER"].includes(productType) && (
        <div className="space-y-4">
          <p className="text-sm text-black/60">
            {productType === "BUNDLE"
              ? "Bundle components, savings, and schedule were configured in Step 3."
              : "No specialized fields are required for this product type."}
          </p>
        </div>
      )}
    </div>
  );
}
