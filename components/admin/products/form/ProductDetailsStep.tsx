"use client";

import { FileText } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useAdminLocale } from "@/components/admin/AdminLocaleProvider";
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
  fragranceFamilyAr: string;
  gender: string;
  notes: { top: string; heart: string; base: string };
  notesAr: { top: string; heart: string; base: string };
  skinType: string;
  skinTypeAr: string;
  keyIngredients: string;
  keyIngredientsAr: string;
  howToUse: string;
  howToUseAr: string;
  onConcentrationChange: (val: string) => void;
  onFragranceFamilyChange: (val: string) => void;
  onFragranceFamilyArChange: (val: string) => void;
  onGenderChange: (val: string) => void;
  onNotesChange: (next: { top: string; heart: string; base: string }) => void;
  onNotesArChange: (next: { top: string; heart: string; base: string }) => void;
  onSkinTypeChange: (val: string) => void;
  onSkinTypeArChange: (val: string) => void;
  onKeyIngredientsChange: (val: string) => void;
  onKeyIngredientsArChange: (val: string) => void;
  onHowToUseChange: (val: string) => void;
  onHowToUseArChange: (val: string) => void;
}

export function ProductDetailsStep({
  visible,
  productType,
  concentration,
  fragranceFamily,
  fragranceFamilyAr,
  gender,
  notes,
  notesAr,
  skinType,
  skinTypeAr,
  keyIngredients,
  keyIngredientsAr,
  howToUse,
  howToUseAr,
  onConcentrationChange,
  onFragranceFamilyChange,
  onFragranceFamilyArChange,
  onGenderChange,
  onNotesChange,
  onNotesArChange,
  onSkinTypeChange,
  onSkinTypeArChange,
  onKeyIngredientsChange,
  onKeyIngredientsArChange,
  onHowToUseChange,
  onHowToUseArChange,
}: ProductDetailsStepProps) {
  const { t } = useAdminLocale();
  const localizedProductType = productType === "PERFUME" ? t("admin.crud.perfumes")
    : productType === "SKINCARE" ? t("admin.crud.skincare")
      : productType === "HAIRCARE" ? t("admin.crud.haircare")
        : productType === "BODYCARE" ? t("admin.crud.bodyCare")
          : t("admin.crud.bundles");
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
          {t("admin.crud.productStep", { type: localizedProductType })}
        </h2>
        <p className="text-xs text-black/60 mt-0.5">
          {t("admin.crud.typeSpecific")}
        </p>
      </div>

      {productType === "PERFUME" && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-1.5">
              <Label>{t("admin.crud.concentrationInput")}</Label>
              <Input
                value={concentration}
                onChange={(e) => onConcentrationChange(e.target.value)}
                placeholder={t("admin.ui.placeholders.concentration")}
              />
            </div>

            <div className="space-y-1.5">
              <Label>{t("admin.crud.genderInput")}</Label>
              <Select value={gender} onValueChange={onGenderChange}>
                <SelectTrigger aria-label={t("admin.crud.genderInput")} className="bg-white">
                  <SelectValue placeholder={t("admin.crud.genderInput")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Unisex">{t("admin.crud.unisex")}</SelectItem>
                  <SelectItem value="Men">{t("admin.crud.men")}</SelectItem>
                  <SelectItem value="Women">{t("admin.crud.women")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-1.5">
              <Label>{t("admin.crud.fragranceFamilyEnglish")}</Label>
              <Input
                value={fragranceFamily}
                onChange={(e) => onFragranceFamilyChange(e.target.value)}
                placeholder={t("admin.ui.placeholders.fragranceFamily")}
              />
            </div>
            <div className="space-y-1.5">
              <Label>العائلة العطرية (العربية)</Label>
              <Input
                dir="rtl"
                value={fragranceFamilyAr}
                onChange={(e) => onFragranceFamilyArChange(e.target.value)}
                placeholder="مثال: خشبي شرقي، زهري حمضي"
              />
            </div>
          </div>

          <div className="rounded-xl border border-line bg-canvas/20 p-5 space-y-4">
              <Label className="text-sm font-semibold text-black">{t("admin.crud.fragrancePyramid")}</Label>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label className="text-xs text-black/70">{t("admin.crud.topNotesEnglish")}</Label>
                <Input
                  value={notes.top}
                  onChange={(e) => onNotesChange({ ...notes, top: e.target.value })}
                  placeholder={t("admin.ui.placeholders.topNotes")}
                  className="mt-1"
                />
              </div>
              <div>
                <Label className="text-xs text-black/70">مكونات القمة — العربية</Label>
                <Input
                  dir="rtl"
                  value={notesAr.top}
                  onChange={(e) => onNotesArChange({ ...notesAr, top: e.target.value })}
                  placeholder="مثال: برغموت، فلفل وردي، زعفران"
                  className="mt-1"
                />
              </div>

              <div>
                <Label className="text-xs text-black/70">{t("admin.crud.heartNotesEnglish")}</Label>
                <Input
                  value={notes.heart}
                  onChange={(e) => onNotesChange({ ...notes, heart: e.target.value })}
                  placeholder={t("admin.ui.placeholders.heartNotes")}
                  className="mt-1"
                />
              </div>
              <div>
                <Label className="text-xs text-black/70">قلب العطر — العربية</Label>
                <Input
                  dir="rtl"
                  value={notesAr.heart}
                  onChange={(e) => onNotesArChange({ ...notesAr, heart: e.target.value })}
                  placeholder="مثال: ورد دمشقي، عود، ياسمين"
                  className="mt-1"
                />
              </div>

              <div>
                <Label className="text-xs text-black/70">{t("admin.crud.baseNotesEnglish")}</Label>
                <Input
                  value={notes.base}
                  onChange={(e) => onNotesChange({ ...notes, base: e.target.value })}
                  placeholder={t("admin.ui.placeholders.baseNotes")}
                  className="mt-1"
                />
              </div>
              <div>
                <Label className="text-xs text-black/70">قاعدة العطر — العربية</Label>
                <Input
                  dir="rtl"
                  value={notesAr.base}
                  onChange={(e) => onNotesArChange({ ...notesAr, base: e.target.value })}
                  placeholder="مثال: عنبر، خشب الصندل، فانيليا، مسك"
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
              <Label>{t("admin.crud.skinHairEnglish")}</Label>
              <Input
                value={skinType}
                onChange={(e) => onSkinTypeChange(e.target.value)}
                placeholder={t("admin.ui.placeholders.skinType")}
              />
            </div>
            <div className="space-y-1.5">
              <Label>نوع البشرة / الشعر (العربية)</Label>
              <Input
                dir="rtl"
                value={skinTypeAr}
                onChange={(e) => onSkinTypeArChange(e.target.value)}
                placeholder="مثال: جميع أنواع البشرة، الحساسة، الجافة"
              />
            </div>

            <div className="space-y-1.5">
              <Label>{t("admin.crud.ingredientsEnglish")}</Label>
              <Input
                value={keyIngredients}
                onChange={(e) => onKeyIngredientsChange(e.target.value)}
                placeholder={t("admin.ui.placeholders.keyIngredients")}
              />
            </div>
            <div className="space-y-1.5">
              <Label>المكونات الرئيسية (العربية)</Label>
              <Input
                dir="rtl"
                value={keyIngredientsAr}
                onChange={(e) => onKeyIngredientsArChange(e.target.value)}
                placeholder="مثال: حمض الهيالورونيك، نياسيناميد"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-1.5">
              <Label>{t("admin.crud.howToUseEnglish")}</Label>
              <Textarea
                rows={3}
                value={howToUse}
                onChange={(e) => onHowToUseChange(e.target.value)}
                placeholder={t("admin.ui.placeholders.howToUse")}
              />
            </div>
            <div className="space-y-1.5">
              <Label>طريقة الاستخدام (العربية)</Label>
              <Textarea
                dir="rtl"
                rows={3}
                value={howToUseAr}
                onChange={(e) => onHowToUseArChange(e.target.value)}
                placeholder="مثال: يُوضع صباحًا ومساءً على بشرة نظيفة..."
              />
            </div>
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
