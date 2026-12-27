"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, type FieldErrors } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import toast from "react-hot-toast";
import {
  Package,
  Image as ImageIcon,
  Layers,
  FileText,
  Check,
  Save,
} from "lucide-react";
import { DirectionalArrow } from "@/components/ui/DirectionalArrow";
import { productFormSchema, type ProductFormData, type ProductType } from "@/lib/validations";
import { slugOrFallback } from "@/lib/utils";
import { fetchList } from "@/lib/api-client";
import { useUnsavedChangesWarning } from "@/lib/hooks/use-unsaved-changes";
import { Button } from "@/components/ui/button";
import { useAdminLocale } from "@/components/admin/AdminLocaleProvider";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { type BundleItemState, type AvailableProductVariant } from "@/components/admin/BundleBuilder";
import { ProductMediaStep } from "@/components/admin/products/form/ProductMediaStep";
import { ProductVariantsStep, type VariantInput } from "@/components/admin/products/form/ProductVariantsStep";
import { ProductDetailsStep } from "@/components/admin/products/form/ProductDetailsStep";

interface Category {
  id: string;
  name: string;
}

interface Brand {
  id: string;
  name: string;
  slug: string;
  isOwn: boolean;
}

interface ProductFormInitialData {
  id?: string;
  name?: string;
  nameAr?: string | null;
  slug?: string;
  description?: string;
  descriptionAr?: string | null;
  price?: number;
  comparePrice?: number | null;
  lowStockThreshold?: number;
  imageUrl?: string;
  imageAlt?: string | null;
  imageAltAr?: string | null;
  images?: string[] | string;
  gender?: string | null;
  categoryId?: string | null;
  brandId?: string | null;
  type?: ProductType;
  isActive?: boolean;
  isFeatured?: boolean;
  isBestSeller?: boolean;
  isNew?: boolean;
  startsAt?: string | null;
  endsAt?: string | null;
  concentration?: string | null;
  fragranceFamily?: string | null;
  fragranceFamilyAr?: string | null;
  topNotes?: string | null;
  topNotesAr?: string | null;
  heartNotes?: string | null;
  heartNotesAr?: string | null;
  baseNotes?: string | null;
  baseNotesAr?: string | null;
  skinType?: string | null;
  skinTypeAr?: string | null;
  keyIngredients?: string | null;
  keyIngredientsAr?: string | null;
  howToUse?: string | null;
  howToUseAr?: string | null;
  notes?: { top?: string[]; heart?: string[]; base?: string[] } | null;
  notesAr?: string | null;
  variants?: VariantInput[];
  bundleItems?: Array<{
    variantId?: string;
    quantity: number;
    variant?: {
      id: string;
      size: string;
      price: number;
      stock: number;
      product?: {
        name: string;
        brandId?: string | null;
        brand?: { name: string; isOwn: boolean } | null;
        type?: ProductType;
      };
    };
  }>;
}

interface ProductListResponseItem {
  id: string;
  name: string;
  type: ProductType;
  brandId: string | null;
  brand?: { name: string; isOwn: boolean } | null;
  variants?: Array<{ id: string; size: string; price: number; stock: number }>;
}

const NONE = "__none__";
const emptyVariant: VariantInput = { size: "Standard", price: 0, stock: 0, isDefault: true };

const STEPS = [
  { id: 1, label: "Basics", icon: Package },
  { id: 2, label: "Images", icon: ImageIcon },
  { id: 3, label: "Pricing & Variants", icon: Layers },
  { id: 4, label: "Details", icon: FileText },
];

function toDatetimeLocal(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function ProductForm({ initialData }: { initialData?: ProductFormInitialData }) {
  const router = useRouter();
  const { t } = useAdminLocale();
  const [currentStep, setCurrentStep] = useState(1);
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [availableVariants, setAvailableVariants] = useState<AvailableProductVariant[]>([]);

  const [productType, setProductType] = useState<ProductType>((initialData?.type as ProductType) || "PERFUME");
  const [brandId, setBrandId] = useState<string>(initialData?.brandId || "");
  const [categoryId, setCategoryId] = useState<string>(initialData?.categoryId || "");
  const [coverImage, setCoverImage] = useState<string>(initialData?.imageUrl || "");
  const [imageAlt, setImageAlt] = useState<string>(initialData?.imageAlt || "");
  const [imageAltAr, setImageAltAr] = useState<string>(initialData?.imageAltAr || "");
  const [lowStockThreshold, setLowStockThreshold] = useState<number>(initialData?.lowStockThreshold ?? 3);
  const [startsAt, setStartsAt] = useState<string>(() => toDatetimeLocal(initialData?.startsAt));
  const [endsAt, setEndsAt] = useState<string>(() => toDatetimeLocal(initialData?.endsAt));
  const [slugConflict, setSlugConflict] = useState<{ message: string; suggestedSlug: string } | null>(null);

  const [galleryImages, setGalleryImages] = useState<string[]>(() => {
    if (!initialData?.images) return [];
    if (typeof initialData.images === "string") {
      try {
        return JSON.parse(initialData.images);
      } catch {
        return [];
      }
    }
    return initialData.images;
  });

  const [notes, setNotes] = useState({
    top: initialData?.topNotes || initialData?.notes?.top?.join(", ") || "",
    heart: initialData?.heartNotes || initialData?.notes?.heart?.join(", ") || "",
    base: initialData?.baseNotes || initialData?.notes?.base?.join(", ") || "",
  });

  const [notesAr, setNotesAr] = useState({
    top: initialData?.topNotesAr || "",
    heart: initialData?.heartNotesAr || "",
    base: initialData?.baseNotesAr || "",
  });

  const [concentration, setConcentration] = useState(initialData?.concentration || "");
  const [fragranceFamily, setFragranceFamily] = useState(initialData?.fragranceFamily || "");
  const [fragranceFamilyAr, setFragranceFamilyAr] = useState(initialData?.fragranceFamilyAr || "");
  const [skinType, setSkinType] = useState(initialData?.skinType || "");
  const [skinTypeAr, setSkinTypeAr] = useState(initialData?.skinTypeAr || "");
  const [keyIngredients, setKeyIngredients] = useState(initialData?.keyIngredients || "");
  const [keyIngredientsAr, setKeyIngredientsAr] = useState(initialData?.keyIngredientsAr || "");
  const [howToUse, setHowToUse] = useState(initialData?.howToUse || "");
  const [howToUseAr, setHowToUseAr] = useState(initialData?.howToUseAr || "");
  const [gender, setGender] = useState<string>(initialData?.gender || "Unisex");

  const [variants, setVariants] = useState<VariantInput[]>(
    initialData?.variants && initialData.variants.length > 0 ? initialData.variants : [emptyVariant]
  );

  const [bundlePrice, setBundlePrice] = useState<number>(() => {
    if (initialData?.type === "BUNDLE") {
      const def = initialData.variants?.find((v) => v.isDefault) || initialData.variants?.[0];
      return def ? def.price : initialData.price || 0;
    }
    return 0;
  });

  const [bundleItems, setBundleItems] = useState<BundleItemState[]>(() => {
    if (initialData?.bundleItems && Array.isArray(initialData.bundleItems)) {
      return initialData.bundleItems.map((bi) => ({
        variantId: bi.variantId || bi.variant?.id || "",
        quantity: bi.quantity,
        productName: bi.variant?.product?.name || "Product",
        variantSize: bi.variant?.size || "",
        regularPrice: bi.variant?.price || 0,
        stock: bi.variant?.stock || 0,
        brandId: bi.variant?.product?.brandId || null,
        brandName: bi.variant?.product?.brand?.name || "",
        isOwnBrand: Boolean(bi.variant?.product?.brand?.isOwn),
        productType: bi.variant?.product?.type || "PERFUME",
      }));
    }
    return [];
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDirty, setIsDirty] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<ProductFormData>({
    resolver: zodResolver(productFormSchema) as never,
    defaultValues: {
      name: initialData?.name || "",
      nameAr: initialData?.nameAr || "",
      slug: initialData?.slug || "",
      description: initialData?.description || "",
      descriptionAr: initialData?.descriptionAr || "",
      comparePrice: initialData?.comparePrice,
      imageUrl: initialData?.imageUrl || "",
      images: Array.isArray(initialData?.images) ? initialData?.images : [],
      gender: (initialData?.gender as ProductFormData["gender"]) || "Unisex",
      categoryId: initialData?.categoryId || "",
      isFeatured: initialData?.isFeatured || false,
      isBestSeller: initialData?.isBestSeller || false,
      isNew: initialData?.isNew || false,
      isActive: initialData?.isActive ?? false,
    },
  });

  useUnsavedChangesWarning(isDirty);

  useEffect(() => {
    fetchList<Category>("/api/admin/categories", "Categories").then(setCategories).catch(() => {});
    fetchList<Brand>("/api/admin/brands", "Brands").then(setBrands).catch(() => {});
    fetchList<ProductListResponseItem>("/api/admin/products", "Products")
      .then((prods) => {
        const flatVariants: AvailableProductVariant[] = [];
        for (const p of prods) {
          if (p.id === initialData?.id || p.type === "BUNDLE") continue;
          for (const v of p.variants || []) {
            flatVariants.push({
              variantId: v.id,
              productId: p.id,
              productName: p.name,
              productType: p.type || "PERFUME",
              variantSize: v.size,
              price: v.price,
              stock: v.stock,
              brandId: p.brandId,
              brandName: p.brand?.name || "",
              isOwnBrand: Boolean(p.brand?.isOwn),
            });
          }
        }
        setAvailableVariants(flatVariants);
      })
      .catch(() => {});
  }, [initialData?.id]);

  useEffect(() => {
    if (coverImage) setValue("imageUrl", coverImage, { shouldValidate: true });
  }, [coverImage, setValue]);

  const markDirty = () => setIsDirty(true);

  const addVariant = () => {
    setVariants((prev) => [...prev, { size: "", price: 0, stock: 0, isDefault: prev.length === 0 }]);
    markDirty();
  };

  const removeVariant = (index: number) => {
    if (variants.length <= 1) {
      toast.error(t("admin.toasts.productNeedVariant"));
      return;
    }
    const next = variants.filter((_, i) => i !== index);
    if (variants[index].isDefault && next.length > 0) next[0].isDefault = true;
    setVariants(next);
    markDirty();
  };

  const updateVariant = (index: number, patch: Partial<VariantInput>) => {
    setVariants((prev) =>
      prev.map((v, i) => (i !== index ? (patch.isDefault ? { ...v, isDefault: false } : v) : { ...v, ...patch }))
    );
    markDirty();
  };

  const onSubmit = async (data: ProductFormData) => {
    if (isSubmitting) return;
    setSlugConflict(null);

    const allImages = [coverImage, ...galleryImages].filter(Boolean);
    if (allImages.length === 0) {
      toast.error(t("admin.toasts.productNeedImage"));
      setCurrentStep(2);
      return;
    }

    let finalVariants: VariantInput[] = [];
    let finalBundleItems: Array<{ variantId: string; quantity: number; sortOrder: number }> | undefined;

    if (productType === "BUNDLE") {
      if (bundleItems.length < 2) {
        toast.error(t("admin.toasts.bundleNeedComponents"));
        setCurrentStep(3);
        return;
      }
      if (!bundlePrice || bundlePrice <= 0) {
        toast.error(t("admin.toasts.bundleNeedPrice"));
        setCurrentStep(3);
        return;
      }
      finalVariants = [{ size: "Bundle", price: bundlePrice, stock: 0, isDefault: true }];
      finalBundleItems = bundleItems.map((bi, i) => ({ variantId: bi.variantId, quantity: bi.quantity, sortOrder: i }));
    } else {
      for (const v of variants) {
        if (!v.size.trim()) {
          toast.error(t("admin.toasts.variantNeedName"));
          setCurrentStep(3);
          return;
        }
        if (v.price <= 0) {
          toast.error(t("admin.toasts.variantNeedPrice"));
          setCurrentStep(3);
          return;
        }
      }
      finalVariants = variants;
    }

    setIsSubmitting(true);
    try {
      const sanitizedComparePrice =
        data.comparePrice && !isNaN(Number(data.comparePrice)) && Number(data.comparePrice) > 0
          ? Number(data.comparePrice)
          : null;

      const payload = {
        ...data,
        comparePrice: sanitizedComparePrice,
        type: productType,
        brandId: brandId && brandId !== NONE ? brandId : null,
        categoryId: categoryId && categoryId !== NONE ? categoryId : null,
        imageUrl: allImages[0],
        imageAlt: imageAlt.trim() || data.name,
        imageAltAr: imageAltAr.trim() || null,
        lowStockThreshold,
        startsAt: productType === "BUNDLE" && startsAt ? new Date(startsAt).toISOString() : null,
        endsAt: productType === "BUNDLE" && endsAt ? new Date(endsAt).toISOString() : null,
        images: allImages.slice(1),
        variants: finalVariants,
        gender: gender || null,
        concentration: productType === "PERFUME" ? concentration || null : null,
        fragranceFamily: productType === "PERFUME" ? fragranceFamily || null : null,
        fragranceFamilyAr: productType === "PERFUME" ? fragranceFamilyAr || null : null,
        topNotes: productType === "PERFUME" ? notes.top || null : null,
        topNotesAr: productType === "PERFUME" ? notesAr.top || null : null,
        heartNotes: productType === "PERFUME" ? notes.heart || null : null,
        heartNotesAr: productType === "PERFUME" ? notesAr.heart || null : null,
        baseNotes: productType === "PERFUME" ? notes.base || null : null,
        baseNotesAr: productType === "PERFUME" ? notesAr.base || null : null,
        skinType: ["SKINCARE", "HAIRCARE", "BODYCARE"].includes(productType) ? skinType || null : null,
        skinTypeAr: ["SKINCARE", "HAIRCARE", "BODYCARE"].includes(productType) ? skinTypeAr || null : null,
        keyIngredients: ["SKINCARE", "HAIRCARE", "BODYCARE"].includes(productType) ? keyIngredients || null : null,
        keyIngredientsAr: ["SKINCARE", "HAIRCARE", "BODYCARE"].includes(productType) ? keyIngredientsAr || null : null,
        howToUse: ["SKINCARE", "HAIRCARE", "BODYCARE"].includes(productType) ? howToUse || null : null,
        howToUseAr: ["SKINCARE", "HAIRCARE", "BODYCARE"].includes(productType) ? howToUseAr || null : null,
        notes:
          productType === "PERFUME"
            ? {
                top: notes.top ? notes.top.split(",").map((s) => s.trim()).filter(Boolean) : [],
                heart: notes.heart ? notes.heart.split(",").map((s) => s.trim()).filter(Boolean) : [],
                base: notes.base ? notes.base.split(",").map((s) => s.trim()).filter(Boolean) : [],
              }
            : null,
        notesAr:
          productType === "PERFUME" && (notesAr.top || notesAr.heart || notesAr.base)
            ? JSON.stringify({
                top: notesAr.top ? notesAr.top.split(",").map((s) => s.trim()).filter(Boolean) : [],
                heart: notesAr.heart ? notesAr.heart.split(",").map((s) => s.trim()).filter(Boolean) : [],
                base: notesAr.base ? notesAr.base.split(",").map((s) => s.trim()).filter(Boolean) : [],
              })
            : null,
        ...(finalBundleItems ? { bundleItems: finalBundleItems } : {}),
      };

      const url = initialData?.id ? `/api/admin/products/${initialData.id}` : "/api/admin/products";
      const method = initialData?.id ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({}));

      if (!res.ok) {
        if (res.status === 409 && json.suggestedSlug) {
          setSlugConflict({
            message: json.error || "This slug is already in use.",
            suggestedSlug: json.suggestedSlug,
          });
          setCurrentStep(1);
        }
        toast.error(json.error || t("admin.toasts.productSaveFailed"));
        return;
      }

      setIsDirty(false);
      toast.success(initialData?.id ? t("admin.toasts.productUpdated") : t("admin.toasts.productSavedDraft"));
      router.push("/admin/products");
      router.refresh();
    } catch (err: unknown) {
      toast.error((err as Error).message || t("admin.toasts.productSaveFailed"));
    } finally {
      setIsSubmitting(false);
    }
  };

  const onInvalid = (formErrors: FieldErrors<ProductFormData>) => {
    const keys = Object.keys(formErrors);
    if (keys.length === 0) return;
    const firstKey = keys[0];
    toast.error(formErrors[firstKey as keyof ProductFormData]?.message || t("admin.toasts.formCheckField", { field: firstKey }));
    if (["name", "slug", "description", "comparePrice"].includes(firstKey)) setCurrentStep(1);
    else if (["imageUrl", "images"].includes(firstKey)) setCurrentStep(2);
    else if (["variants", "bundleItems"].includes(firstKey)) setCurrentStep(3);
  };

  return (
    <form onSubmit={handleSubmit(onSubmit, onInvalid)} className="space-y-6 pb-28">
      <div className="rounded-2xl border border-line bg-white p-3 shadow-luxury-sm">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          {STEPS.map((s) => {
            const Icon = s.icon;
            const active = currentStep === s.id;
            const completed = currentStep > s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setCurrentStep(s.id)}
                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-start transition-all text-xs font-semibold ${
                  active ? "bg-black text-white shadow-luxury-sm" : completed ? "bg-primary/10 text-primary" : "text-black/60 hover:bg-canvas/40"
                }`}
              >
                <div className={`h-6 w-6 rounded-lg flex items-center justify-center shrink-0 ${active ? "bg-primary text-white" : completed ? "bg-primary/30 text-primary" : "bg-black/5 text-black/50"}`}>
                  {completed ? <Check className="h-3.5 w-3.5" /> : <Icon className="h-3.5 w-3.5" />}
                </div>
                <span className="truncate">{s.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* STEP 1: BASICS */}
      <div className={currentStep === 1 ? "rounded-2xl border border-line bg-white p-6 shadow-luxury space-y-6" : "hidden"}>
        <div className="border-b border-line pb-4">
          <h2 className="text-lg font-bold text-black font-sans flex items-center gap-2">
            <Package className="h-5 w-5 text-primary" />
            Step 1: Product Basics
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="space-y-1.5">
            <Label htmlFor="product-name">Product Name (English) *</Label>
            <Input
              id="product-name"
              {...register("name")}
              onChange={(e) => {
                register("name").onChange(e);
                markDirty();
                if (!initialData?.id) setValue("slug", slugOrFallback(e.target.value, "product"));
              }}
              placeholder={t("admin.ui.placeholders.productName")}
            />
            {errors.name && <p className="text-xs text-red-500">{errors.name.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="product-name-ar">اسم المنتج (العربية)</Label>
            <Input
              id="product-name-ar"
              dir="rtl"
              {...register("nameAr")}
              onChange={(e) => {
                register("nameAr").onChange(e);
                markDirty();
              }}
              placeholder="مثال: ماء عطر فيلفيت روز"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="product-slug">URL Slug *</Label>
            <Input
              id="product-slug"
              {...register("slug")}
              onChange={(e) => {
                register("slug").onChange(e);
                setSlugConflict(null);
                markDirty();
              }}
              placeholder={t("admin.ui.placeholders.productSlug")}
            />
            {errors.slug && <p className="text-xs text-red-500">{errors.slug.message}</p>}
            {slugConflict && (
              <div className="rounded-lg border border-amber-300 bg-amber-50 p-2.5 text-xs text-amber-900 flex items-center justify-between gap-2">
                <span>
                  {slugConflict.message} Suggested: <strong className="font-mono">{slugConflict.suggestedSlug}</strong>
                </span>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-7 text-xs shrink-0"
                  onClick={() => {
                    setValue("slug", slugConflict.suggestedSlug, { shouldValidate: true });
                    setSlugConflict(null);
                    markDirty();
                  }}
                >
                  Use suggested
                </Button>
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <Label>Product Type *</Label>
            <Select value={productType} onValueChange={(val: ProductType) => { setProductType(val); markDirty(); }}>
              <SelectTrigger aria-label={t("admin.crud.allTypes")} className="bg-white"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="PERFUME">{t("admin.crud.perfumes")}</SelectItem>
                <SelectItem value="SKINCARE">{t("admin.crud.skincare")}</SelectItem>
                <SelectItem value="HAIRCARE">{t("admin.crud.haircare")}</SelectItem>
                <SelectItem value="BODYCARE">{t("admin.crud.bodyCareType")}</SelectItem>
                <SelectItem value="BUNDLE">Bundle (Special Multi-pack)</SelectItem>
                <SelectItem value="OTHER">{t("admin.crud.other")}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>{t("admin.crud.brandName")}</Label>
            <Select value={brandId || NONE} onValueChange={(v) => { setBrandId(v); markDirty(); }}>
              <SelectTrigger aria-label={t("admin.crud.brandName")} className="bg-white"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value={NONE}>— No Brand —</SelectItem>
                {brands.map((b) => (
                  <SelectItem key={b.id} value={b.id}>
                    {b.name} {b.isOwn ? "(POTION Own Line)" : "(Partner Brand)"}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>{t("admin.crud.categoryName")}</Label>
            <Select value={categoryId || NONE} onValueChange={(v) => { setCategoryId(v); markDirty(); }}>
              <SelectTrigger aria-label={t("admin.crud.categoryName")} className="bg-white"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value={NONE}>— None —</SelectItem>
                {categories.map((c) => (<SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="compare-price">Compare-at Price (EGP, optional)</Label>
            <Input
              id="compare-price"
              type="number"
              step={0.5}
              {...register("comparePrice", {
                setValueAs: (v) => (v === "" || v === null || v === undefined || isNaN(Number(v)) ? undefined : Number(v)),
              })}
              onChange={(e) => { register("comparePrice").onChange(e); markDirty(); }}
              placeholder={t("admin.ui.placeholders.comparePrice")}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="description">Full Description (English) *</Label>
            <Textarea
              id="description"
              rows={4}
              {...register("description")}
              onChange={(e) => { register("description").onChange(e); markDirty(); }}
            />
            {errors.description && <p className="text-xs text-red-500">{errors.description.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="description-ar">الوصف الكامل (العربية)</Label>
            <Textarea
              id="description-ar"
              dir="rtl"
              rows={4}
              {...register("descriptionAr")}
              onChange={(e) => { register("descriptionAr").onChange(e); markDirty(); }}
            />
          </div>
        </div>

        <div className="border-t border-line pt-5">
          <h3 className="text-sm font-bold text-black mb-3">Visibility & Badges</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
            <div className="flex items-center justify-between p-3.5 rounded-xl border border-line bg-canvas/20">
              <div>
                <p className="text-xs font-semibold text-black">{watch("isActive") ? "Published" : "Draft (hidden)"}</p>
                <p className="text-black/50 text-caption">{watch("isActive") ? "Visible in shop" : "Hidden until published"}</p>
              </div>
              <Switch aria-label={t("admin.crud.published")} checked={watch("isActive")} onCheckedChange={(v) => { setValue("isActive", v); markDirty(); }} />
            </div>
            <div className="flex items-center justify-between p-3.5 rounded-xl border border-line bg-canvas/20">
              <div><p className="text-xs font-semibold text-black">{t("admin.crud.featured")}</p><p className="text-black/50 text-caption">{t("admin.crud.homepageGrid")}</p></div>
              <Switch aria-label={t("admin.crud.featured")} checked={watch("isFeatured")} onCheckedChange={(v) => { setValue("isFeatured", v); markDirty(); }} />
            </div>
            <div className="flex items-center justify-between p-3.5 rounded-xl border border-line bg-canvas/20">
              <div><p className="text-xs font-semibold text-black">{t("admin.crud.bestSeller")}</p><p className="text-black/50 text-caption">{t("admin.crud.bestSellerHelp")}</p></div>
              <Switch aria-label={t("admin.crud.bestSeller")} checked={watch("isBestSeller")} onCheckedChange={(v) => { setValue("isBestSeller", v); markDirty(); }} />
            </div>
            <div className="flex items-center justify-between p-3.5 rounded-xl border border-line bg-canvas/20">
              <div><p className="text-xs font-semibold text-black">{t("admin.crud.newArrival")}</p><p className="text-black/50 text-caption">{t("admin.crud.newArrivalHelp")}</p></div>
              <Switch aria-label={t("admin.crud.newArrival")} checked={watch("isNew")} onCheckedChange={(v) => { setValue("isNew", v); markDirty(); }} />
            </div>
          </div>
        </div>
      </div>

      <ProductMediaStep
        visible={currentStep === 2}
        coverImage={coverImage}
        galleryImages={galleryImages}
        imageAlt={imageAlt}
        imageAltAr={imageAltAr}
        productName={watch("name")}
        onImagesChange={(urls) => {
          setCoverImage(urls[0] || "");
          setGalleryImages(urls.slice(1));
          setValue("imageUrl", urls[0] || "");
          setValue("images", urls.slice(1));
          markDirty();
        }}
        onImageAltChange={(val) => { setImageAlt(val); markDirty(); }}
        onImageAltArChange={(val) => { setImageAltAr(val); markDirty(); }}
      />

      <ProductVariantsStep
        visible={currentStep === 3}
        productType={productType}
        variants={variants}
        lowStockThreshold={lowStockThreshold}
        onLowStockThresholdChange={(val) => { setLowStockThreshold(val); markDirty(); }}
        onAddVariant={addVariant}
        onRemoveVariant={removeVariant}
        onUpdateVariant={updateVariant}
        bundlePrice={bundlePrice}
        onBundlePriceChange={(p) => { setBundlePrice(p); markDirty(); }}
        bundleItems={bundleItems}
        onBundleItemsChange={(items) => { setBundleItems(items); markDirty(); }}
        availableVariants={availableVariants}
        brands={brands}
        startsAt={startsAt}
        endsAt={endsAt}
        onStartsAtChange={(v) => { setStartsAt(v); markDirty(); }}
        onEndsAtChange={(v) => { setEndsAt(v); markDirty(); }}
      />

      <ProductDetailsStep
        visible={currentStep === 4}
        productType={productType}
        concentration={concentration}
        fragranceFamily={fragranceFamily}
        fragranceFamilyAr={fragranceFamilyAr}
        gender={gender}
        notes={notes}
        notesAr={notesAr}
        skinType={skinType}
        skinTypeAr={skinTypeAr}
        keyIngredients={keyIngredients}
        keyIngredientsAr={keyIngredientsAr}
        howToUse={howToUse}
        howToUseAr={howToUseAr}
        onConcentrationChange={(v) => { setConcentration(v); markDirty(); }}
        onFragranceFamilyChange={(v) => { setFragranceFamily(v); markDirty(); }}
        onFragranceFamilyArChange={(v) => { setFragranceFamilyAr(v); markDirty(); }}
        onGenderChange={(v) => { setGender(v); setValue("gender", v as ProductFormData["gender"]); markDirty(); }}
        onNotesChange={(n) => { setNotes(n); markDirty(); }}
        onNotesArChange={(n) => { setNotesAr(n); markDirty(); }}
        onSkinTypeChange={(v) => { setSkinType(v); markDirty(); }}
        onSkinTypeArChange={(v) => { setSkinTypeAr(v); markDirty(); }}
        onKeyIngredientsChange={(v) => { setKeyIngredients(v); markDirty(); }}
        onKeyIngredientsArChange={(v) => { setKeyIngredientsAr(v); markDirty(); }}
        onHowToUseChange={(v) => { setHowToUse(v); markDirty(); }}
        onHowToUseArChange={(v) => { setHowToUseAr(v); markDirty(); }}
      />

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 px-4 py-3 backdrop-blur md:start-16 lg:start-64">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs text-black/60 hidden sm:inline">
              {t("admin.ui.productForm.stepOf", { step: currentStep, label: STEPS[currentStep - 1].label })}
            </span>
            {isDirty && (
              <span className="inline-flex items-center gap-1 font-semibold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full text-caption">
                {t("admin.ui.productForm.unsavedChanges")}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {currentStep > 1 && (
              <Button type="button" variant="outline" size="sm" onClick={() => setCurrentStep(currentStep - 1)} className="gap-1">
                <DirectionalArrow variant="prev" className="h-3.5 w-3.5" /> {t("admin.ui.productForm.back")}
              </Button>
            )}
            {currentStep < 4 && (
              <Button type="button" size="sm" onClick={() => setCurrentStep(currentStep + 1)} className="gap-1 bg-black text-white hover:bg-primary">
                {t("admin.ui.productForm.next")} <DirectionalArrow variant="next" className="h-3.5 w-3.5" />
              </Button>
            )}
            <Button type="submit" size="sm" disabled={isSubmitting} className="gap-1.5 bg-primary text-white font-bold hover:bg-primary-hover shadow-luxury-sm">
              <Save className="h-3.5 w-3.5" />
              {isSubmitting ? t("admin.ui.productForm.saving") : initialData?.id ? t("admin.ui.productForm.updateProduct") : watch("isActive") ? t("admin.ui.productForm.publishProduct") : t("admin.ui.productForm.saveDraft")}
            </Button>
          </div>
        </div>
      </div>
    </form>
  );
}
