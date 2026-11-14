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
  Plus,
  Trash2,
  Check,
  ArrowRight,
  ArrowLeft,
  Save,
} from "lucide-react";
import { productFormSchema, type ProductFormData, type ProductType } from "@/lib/validations";
import { slugOrFallback } from "@/lib/utils";
import { fetchList, fetchJson } from "@/lib/api-client";
import { MultiImageUpload } from "@/components/admin/MultiImageUpload";
import { Button } from "@/components/ui/button";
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
import {
  BundleBuilder,
  type BundleItemState,
  type AvailableProductVariant,
} from "@/components/admin/BundleBuilder";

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

interface VariantInput {
  id?: string;
  initialStock?: number;
  size: string;
  price: number;
  stock: number;
  isDefault: boolean;
}

interface ProductFormInitialData {
  id?: string;
  name?: string;
  slug?: string;
  description?: string;
  price?: number;
  comparePrice?: number | null;
  imageUrl?: string;
  images?: string[] | string;
  gender?: string | null;
  categoryId?: string | null;
  brandId?: string | null;
  type?: ProductType;
  isActive?: boolean;
  isFeatured?: boolean;
  isBestSeller?: boolean;
  isNew?: boolean;
  concentration?: string | null;
  fragranceFamily?: string | null;
  topNotes?: string | null;
  heartNotes?: string | null;
  baseNotes?: string | null;
  skinType?: string | null;
  keyIngredients?: string | null;
  howToUse?: string | null;
  notes?: {
    top?: string[];
    heart?: string[];
    base?: string[];
  } | null;
  variants?: Array<{
    id?: string;
    size: string;
    price: number;
    stock: number;
    isDefault: boolean;
  }>;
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

interface ProductFormProps {
  initialData?: ProductFormInitialData;
}

interface ProductListResponseItem {
  id: string;
  name: string;
  type: ProductType;
  brandId: string | null;
  brand?: { name: string; isOwn: boolean } | null;
  variants?: Array<{
    id: string;
    size: string;
    price: number;
    stock: number;
  }>;
}

const NONE = "__none__";
const emptyVariant: VariantInput = { size: "Standard", price: 0, stock: 0, isDefault: true };

const STEPS = [
  { id: 1, label: "Basics", icon: Package },
  { id: 2, label: "Images", icon: ImageIcon },
  { id: 3, label: "Pricing & Variants", icon: Layers },
  { id: 4, label: "Details", icon: FileText },
];

export function ProductForm({ initialData }: ProductFormProps) {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState(1);
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [availableVariants, setAvailableVariants] = useState<AvailableProductVariant[]>([]);

  // Form State
  const [productType, setProductType] = useState<ProductType>(
    (initialData?.type as ProductType) || "PERFUME"
  );
  const [brandId, setBrandId] = useState<string>(initialData?.brandId || "");
  const [categoryId, setCategoryId] = useState<string>(initialData?.categoryId || "");
  const [coverImage, setCoverImage] = useState<string>(initialData?.imageUrl || "");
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

  // Fragrance notes
  const [notes, setNotes] = useState({
    top: initialData?.topNotes || initialData?.notes?.top?.join(", ") || "",
    heart: initialData?.heartNotes || initialData?.notes?.heart?.join(", ") || "",
    base: initialData?.baseNotes || initialData?.notes?.base?.join(", ") || "",
  });

  // Type-specific care fields
  const [concentration, setConcentration] = useState(initialData?.concentration || "");
  const [fragranceFamily, setFragranceFamily] = useState(initialData?.fragranceFamily || "");
  const [skinType, setSkinType] = useState(initialData?.skinType || "");
  const [keyIngredients, setKeyIngredients] = useState(initialData?.keyIngredients || "");
  const [howToUse, setHowToUse] = useState(initialData?.howToUse || "");
  const [gender, setGender] = useState<string>(initialData?.gender || "Unisex");

  // Standard Variants
  const [variants, setVariants] = useState<VariantInput[]>(
    initialData?.variants && initialData.variants.length > 0
      ? initialData.variants
      : [emptyVariant]
  );

  // Bundle Items State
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
      slug: initialData?.slug || "",
      description: initialData?.description || "",
      comparePrice: initialData?.comparePrice,
      imageUrl: initialData?.imageUrl || "",
      images: Array.isArray(initialData?.images) ? initialData?.images : [],
      gender: (initialData?.gender as ProductFormData["gender"]) || "Unisex",
      categoryId: initialData?.categoryId || "",
      isFeatured: initialData?.isFeatured || false,
      isBestSeller: initialData?.isBestSeller || false,
      isNew: initialData?.isNew || false,
      isActive: initialData?.isActive ?? true,
    },
  });

  // Load categories and brands
  useEffect(() => {
    fetchList<Category>("/api/admin/categories", "Categories").then(setCategories).catch(() => {});
    fetchList<Brand>("/api/admin/brands", "Brands").then(setBrands).catch(() => {});
    
    // Load existing products and variants for the bundle builder picker
    fetchList<ProductListResponseItem>("/api/admin/products", "Products")
      .then((prods) => {
        const flatVariants: AvailableProductVariant[] = [];
        for (const p of prods) {
          if (p.id === initialData?.id) continue; // cannot contain itself
          if (p.type === "BUNDLE") continue; // cannot contain bundles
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

  // Unsaved changes prompt
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isDirty) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty]);

  // Sync cover image with react-hook-form value
  useEffect(() => {
    if (coverImage) {
      setValue("imageUrl", coverImage, { shouldValidate: true });
    }
  }, [coverImage, setValue]);

  const markDirty = () => setIsDirty(true);

  // Variant operations for standard products
  const addVariant = () => {
    setVariants((prev) => [
      ...prev,
      { size: "", price: 0, stock: 0, isDefault: prev.length === 0 },
    ]);
    markDirty();
  };

  const removeVariant = (index: number) => {
    if (variants.length <= 1) {
      toast.error("A product must have at least one size variant");
      return;
    }
    const removedWasDefault = variants[index].isDefault;
    const next = variants.filter((_, i) => i !== index);
    if (removedWasDefault && next.length > 0) {
      next[0].isDefault = true;
    }
    setVariants(next);
    markDirty();
  };

  const updateVariant = (index: number, patch: Partial<VariantInput>) => {
    setVariants((prev) =>
      prev.map((v, i) => {
        if (i !== index) {
          return patch.isDefault ? { ...v, isDefault: false } : v;
        }
        return { ...v, ...patch };
      })
    );
    markDirty();
  };

  const onSubmit = async (data: ProductFormData) => {
    if (isSubmitting) return;

    // Validate images
    const allImages = [coverImage, ...galleryImages].filter(Boolean);
    if (allImages.length === 0) {
      toast.error("Please provide at least one product image");
      setCurrentStep(2);
      return;
    }

    // Build payload according to product type
    let finalVariants: Array<{ size: string; price: number; stock: number; isDefault: boolean }> = [];
    let finalBundleItems: Array<{ variantId: string; quantity: number; sortOrder: number }> | undefined = undefined;

    if (productType === "BUNDLE") {
      if (bundleItems.length < 2) {
        toast.error("A bundle must contain at least 2 distinct component products");
        setCurrentStep(3);
        return;
      }
      if (!bundlePrice || bundlePrice <= 0) {
        toast.error("Please enter a valid bundle price greater than 0");
        setCurrentStep(3);
        return;
      }

      finalVariants = [
        {
          size: "Bundle",
          price: bundlePrice,
          stock: 0, // derived on server
          isDefault: true,
        },
      ];

      finalBundleItems = bundleItems.map((bi, i) => ({
        variantId: bi.variantId,
        quantity: bi.quantity,
        sortOrder: i,
      }));
    } else {
      for (const v of variants) {
        if (!v.size.trim()) {
          toast.error("All variant sizes must be named (e.g. 50ml, 100ml, 250g)");
          setCurrentStep(3);
          return;
        }
        if (v.price <= 0) {
          toast.error("All variant prices must be greater than 0");
          setCurrentStep(3);
          return;
        }
      }
      finalVariants = variants;
    }

    setIsSubmitting(true);
    try {
      const sanitizedComparePrice =
        data.comparePrice !== undefined &&
        data.comparePrice !== null &&
        !isNaN(Number(data.comparePrice)) &&
        Number(data.comparePrice) > 0
          ? Number(data.comparePrice)
          : null;

      const payload = {
        ...data,
        comparePrice: sanitizedComparePrice,
        type: productType,
        brandId: brandId && brandId !== NONE ? brandId : null,
        categoryId: categoryId && categoryId !== NONE ? categoryId : null,
        imageUrl: allImages[0],
        images: allImages.slice(1),
        variants: finalVariants,
        gender: gender || null,
        // Type-specific details
        concentration: productType === "PERFUME" ? concentration || null : null,
        fragranceFamily: productType === "PERFUME" ? fragranceFamily || null : null,
        topNotes: productType === "PERFUME" ? notes.top || null : null,
        heartNotes: productType === "PERFUME" ? notes.heart || null : null,
        baseNotes: productType === "PERFUME" ? notes.base || null : null,
        skinType: ["SKINCARE", "HAIRCARE", "BODYCARE"].includes(productType) ? skinType || null : null,
        keyIngredients: ["SKINCARE", "HAIRCARE", "BODYCARE"].includes(productType) ? keyIngredients || null : null,
        howToUse: ["SKINCARE", "HAIRCARE", "BODYCARE"].includes(productType) ? howToUse || null : null,
        notes:
          productType === "PERFUME"
            ? {
                top: notes.top ? notes.top.split(",").map((s: string) => s.trim()).filter(Boolean) : [],
                heart: notes.heart ? notes.heart.split(",").map((s: string) => s.trim()).filter(Boolean) : [],
                base: notes.base ? notes.base.split(",").map((s: string) => s.trim()).filter(Boolean) : [],
              }
            : null,
        ...(finalBundleItems ? { bundleItems: finalBundleItems } : {}),
      };

      const url = initialData?.id ? `/api/admin/products/${initialData.id}` : "/api/admin/products";
      const method = initialData?.id ? "PATCH" : "POST";

      await fetchJson(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }, "Failed to save product");

      setIsDirty(false);
      toast.success(initialData?.id ? "Product updated successfully" : "Product created successfully");
      router.push("/admin/products");
      router.refresh();
    } catch (err: unknown) {
      toast.error((err as Error).message || "Failed to save product");
    } finally {
      setIsSubmitting(false);
    }
  };

  const onInvalid = (formErrors: FieldErrors<ProductFormData>) => {
    console.warn("ProductForm validation errors:", formErrors);
    const keys = Object.keys(formErrors);
    if (keys.length === 0) return;

    const firstKey = keys[0];
    const err = formErrors[firstKey as keyof ProductFormData];
    const message = err?.message || `Please check the ${firstKey} field.`;
    toast.error(message);

    if (["name", "slug", "description", "comparePrice", "gender", "categoryId", "brandId"].includes(firstKey)) {
      setCurrentStep(1);
    } else if (["imageUrl", "images"].includes(firstKey)) {
      setCurrentStep(2);
    } else if (["variants", "bundleItems"].includes(firstKey)) {
      setCurrentStep(3);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit, onInvalid)} className="space-y-6 pb-28">
      {/* Stepper Navigation */}
      <div className="rounded-2xl border border-cream-dark bg-white p-3 shadow-luxury-sm">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          {STEPS.map((s) => {
            const Icon = s.icon;
            const isActive = currentStep === s.id;
            const isCompleted = currentStep > s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setCurrentStep(s.id)}
                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-left transition-all text-xs font-semibold ${
                  isActive
                    ? "bg-black text-white shadow-luxury-sm"
                    : isCompleted
                    ? "bg-gold/15 text-brown hover:bg-gold/25"
                    : "text-black/60 hover:bg-cream/40"
                }`}
              >
                <div
                  className={`h-6 w-6 rounded-lg flex items-center justify-center shrink-0 ${
                    isActive
                      ? "bg-gold text-brown"
                      : isCompleted
                      ? "bg-gold/30 text-brown"
                      : "bg-black/5 text-black/50"
                  }`}
                >
                  {isCompleted ? <Check className="h-3.5 w-3.5" /> : <Icon className="h-3.5 w-3.5" />}
                </div>
                <span className="truncate">{s.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* STEP 1: BASICS */}
      <div className={currentStep === 1 ? "rounded-2xl border border-cream-dark bg-white p-6 shadow-luxury space-y-6" : "hidden"}>
        <div className="border-b border-cream-dark pb-4">
            <h2 className="text-lg font-bold text-black font-display flex items-center gap-2">
              <Package className="h-5 w-5 text-gold" />
              Step 1: Product Basics
            </h2>
            <p className="text-xs text-black/60 mt-0.5">
              General information, product category, and high-level classification.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-1.5">
              <Label htmlFor="product-name">Product Name *</Label>
              <Input
                id="product-name"
                {...register("name")}
                onChange={(e) => {
                  register("name").onChange(e);
                  markDirty();
                  if (!initialData?.id) {
                    setValue("slug", slugOrFallback(e.target.value, "product"));
                  }
                }}
                placeholder="e.g. Velvet Rose Eau de Parfum"
              />
              {errors.name && <p className="text-xs text-red-500">{errors.name.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="product-slug">URL Slug *</Label>
              <Input
                id="product-slug"
                {...register("slug")}
                onChange={(e) => {
                  register("slug").onChange(e);
                  markDirty();
                }}
                placeholder="e.g. velvet-rose-edp"
              />
              {errors.slug && <p className="text-xs text-red-500">{errors.slug.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label>Product Type (Top-level section) *</Label>
              <Select
                value={productType}
                onValueChange={(val: ProductType) => {
                  setProductType(val);
                  markDirty();
                }}
              >
                <SelectTrigger className="bg-white">
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="PERFUME">Perfume</SelectItem>
                  <SelectItem value="SKINCARE">Skincare</SelectItem>
                  <SelectItem value="HAIRCARE">Haircare</SelectItem>
                  <SelectItem value="BODYCARE">Body Care</SelectItem>
                  <SelectItem value="BUNDLE">Bundle (Special Multi-pack)</SelectItem>
                  <SelectItem value="OTHER">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Brand *</Label>
              <Select
                value={brandId || NONE}
                onValueChange={(val) => {
                  setBrandId(val);
                  markDirty();
                }}
              >
                <SelectTrigger className="bg-white">
                  <SelectValue placeholder="Select brand" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>— No Brand / Unassigned —</SelectItem>
                  {brands.map((b) => (
                    <SelectItem key={b.id} value={b.id}>
                      {b.name} {b.isOwn ? "(POTION Own Line)" : "(Partner Brand)"}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Category (Sub-section)</Label>
              <Select
                value={categoryId || NONE}
                onValueChange={(val) => {
                  setCategoryId(val);
                  markDirty();
                }}
              >
                <SelectTrigger className="bg-white">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>— None —</SelectItem>
                  {categories.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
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
                  setValueAs: (v) =>
                    v === "" || v === null || v === undefined || isNaN(Number(v)) ? undefined : Number(v),
                })}
                onChange={(e) => {
                  register("comparePrice").onChange(e);
                  markDirty();
                }}
                placeholder="Crossed-out original price"
              />
              {errors.comparePrice && (
                <p className="text-xs text-red-500">{errors.comparePrice.message}</p>
              )}
            </div>

            <div className="md:col-span-2 space-y-1.5">
              <Label htmlFor="description">Full Description *</Label>
              <Textarea
                id="description"
                rows={4}
                {...register("description")}
                onChange={(e) => {
                  register("description").onChange(e);
                  markDirty();
                }}
                placeholder="Detailed product story, craftsmanship, and benefits…"
              />
              {errors.description && <p className="text-xs text-red-500">{errors.description.message}</p>}
            </div>
          </div>

          {/* Visibility and Flags */}
          <div className="border-t border-cream-dark pt-5">
            <h3 className="text-sm font-bold text-black mb-3">Badges & Visibility</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
              <div className="flex items-center justify-between p-3.5 rounded-xl border border-cream-dark bg-cream/20">
                <div>
                  <p className="text-xs font-semibold text-black">Active</p>
                  <p className="text-[11px] text-black/50">Show in shop</p>
                </div>
                <Switch
                  checked={watch("isActive")}
                  onCheckedChange={(v) => {
                    setValue("isActive", v);
                    markDirty();
                  }}
                />
              </div>

              <div className="flex items-center justify-between p-3.5 rounded-xl border border-cream-dark bg-cream/20">
                <div>
                  <p className="text-xs font-semibold text-black">Featured</p>
                  <p className="text-[11px] text-black/50">Homepage grid</p>
                </div>
                <Switch
                  checked={watch("isFeatured")}
                  onCheckedChange={(v) => {
                    setValue("isFeatured", v);
                    markDirty();
                  }}
                />
              </div>

              <div className="flex items-center justify-between p-3.5 rounded-xl border border-cream-dark bg-cream/20">
                <div>
                  <p className="text-xs font-semibold text-black">Best Seller</p>
                  <p className="text-[11px] text-black/50">Top seller badge</p>
                </div>
                <Switch
                  checked={watch("isBestSeller")}
                  onCheckedChange={(v) => {
                    setValue("isBestSeller", v);
                    markDirty();
                  }}
                />
              </div>

              <div className="flex items-center justify-between p-3.5 rounded-xl border border-cream-dark bg-cream/20">
                <div>
                  <p className="text-xs font-semibold text-black">New Arrival</p>
                  <p className="text-[11px] text-black/50">New badge</p>
                </div>
                <Switch
                  checked={watch("isNew")}
                  onCheckedChange={(v) => {
                    setValue("isNew", v);
                    markDirty();
                  }}
                />
              </div>
            </div>
          </div>
        </div>

      {/* STEP 2: IMAGES */}
      <div className={currentStep === 2 ? "rounded-2xl border border-cream-dark bg-white p-6 shadow-luxury space-y-6" : "hidden"}>
        <div className="border-b border-cream-dark pb-4">
          <h2 className="text-lg font-bold text-black font-display flex items-center gap-2">
            <ImageIcon className="h-5 w-5 text-gold" />
            Step 2: Product Photography
          </h2>
          <p className="text-xs text-black/60 mt-0.5">
            Upload high-resolution photography. The first image will be used as the primary cover photo.
          </p>
        </div>

        <div className="space-y-4">
          <MultiImageUpload
            images={[coverImage, ...galleryImages].filter(Boolean)}
            onChange={(urls) => {
              if (urls.length > 0) {
                setCoverImage(urls[0]);
                setGalleryImages(urls.slice(1));
                setValue("imageUrl", urls[0]);
                setValue("images", urls.slice(1));
              } else {
                setCoverImage("");
                setGalleryImages([]);
                setValue("imageUrl", "");
                setValue("images", []);
              }
              markDirty();
            }}
            maxImages={8}
          />
          <p className="text-xs text-black/50">
            Tip: The first image is the cover. Use the left/right arrows to reorder.
          </p>
        </div>
      </div>

      {/* STEP 3: VARIANTS OR BUNDLE BUILDER */}
      <div className={currentStep === 3 ? "space-y-6" : "hidden"}>
        {productType === "BUNDLE" ? (
          <BundleBuilder
            bundlePrice={bundlePrice}
            onBundlePriceChange={(price) => {
              setBundlePrice(price);
              markDirty();
            }}
            items={bundleItems}
            onItemsChange={(items) => {
              setBundleItems(items);
              markDirty();
            }}
            availableVariants={availableVariants}
            brands={brands}
          />
        ) : (
          <div className="rounded-2xl border border-cream-dark bg-white p-6 shadow-luxury space-y-6">
            <div className="border-b border-cream-dark pb-4 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-black font-display flex items-center gap-2">
                  <Layers className="h-5 w-5 text-gold" />
                  Step 3: Sizes, Prices & Inventory
                </h2>
                <p className="text-xs text-black/60 mt-0.5">
                  Configure volume/size options with independent pricing and inventory.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addVariant}
                className="gap-1.5"
              >
                <Plus className="h-4 w-4" /> Add Size
              </Button>
            </div>

            <div className="space-y-3">
              {variants.map((v, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-xl border border-cream-dark bg-cream/20 grid grid-cols-1 sm:grid-cols-12 gap-3 items-center"
                >
                  <div className="sm:col-span-4 space-y-1">
                    <Label className="text-xs text-black/70">Size / Volume *</Label>
                    <Input
                      value={v.size}
                      onChange={(e) => updateVariant(idx, { size: e.target.value })}
                      placeholder="e.g. 50ml, 100ml, 250ml"
                    />
                  </div>

                  <div className="sm:col-span-3 space-y-1">
                    <Label className="text-xs text-black/70">Price (EGP) *</Label>
                    <Input
                      type="number"
                      min={1}
                      step={0.5}
                      value={v.price || ""}
                      onChange={(e) => updateVariant(idx, { price: parseFloat(e.target.value) || 0 })}
                      placeholder="Price"
                    />
                  </div>

                  <div className="sm:col-span-2 space-y-1">
                    <Label className="text-xs text-black/70">Stock *</Label>
                    <Input
                      type="number"
                      min={0}
                      value={v.stock}
                      onChange={(e) => updateVariant(idx, { stock: parseInt(e.target.value) || 0 })}
                      placeholder="Stock"
                    />
                  </div>

                  <div className="sm:col-span-2 flex items-center gap-2 pt-4 sm:pt-0">
                    <Switch
                      id={`default-${idx}`}
                      checked={v.isDefault}
                      onCheckedChange={(checked) => {
                        if (checked) updateVariant(idx, { isDefault: true });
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
                      onClick={() => removeVariant(idx)}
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

      {/* STEP 4: TYPE-SPECIFIC DETAILS */}
      <div className={currentStep === 4 ? "rounded-2xl border border-cream-dark bg-white p-6 shadow-luxury space-y-6" : "hidden"}>
        <div className="border-b border-cream-dark pb-4">
            <h2 className="text-lg font-bold text-black font-display flex items-center gap-2">
              <FileText className="h-5 w-5 text-gold" />
              Step 4: Product Specifications ({productType})
            </h2>
            <p className="text-xs text-black/60 mt-0.5">
              Type-specific attributes displayed on the storefront product page.
            </p>
          </div>

          {/* Perfume specific fields */}
          {productType === "PERFUME" && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div className="space-y-1.5">
                  <Label>Concentration</Label>
                  <Input
                    value={concentration}
                    onChange={(e) => {
                      setConcentration(e.target.value);
                      markDirty();
                    }}
                    placeholder="e.g. Eau de Parfum, Extrait"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label>Fragrance Family</Label>
                  <Input
                    value={fragranceFamily}
                    onChange={(e) => {
                      setFragranceFamily(e.target.value);
                      markDirty();
                    }}
                    placeholder="e.g. Oriental Woody, Citrus Floral"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label>Gender</Label>
                  <Select
                    value={gender}
                    onValueChange={(val) => {
                      setGender(val);
                      setValue("gender", val as ProductFormData["gender"]);
                      markDirty();
                    }}
                  >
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

              <div className="rounded-xl border border-cream-dark bg-cream/20 p-5 space-y-4">
                <Label className="text-sm font-semibold text-black">Fragrance Pyramid Notes</Label>
                <div className="space-y-3">
                  <div>
                    <Label className="text-xs text-black/70">Top Notes (comma-separated)</Label>
                    <Input
                      value={notes.top}
                      onChange={(e) => {
                        setNotes({ ...notes, top: e.target.value });
                        markDirty();
                      }}
                      placeholder="e.g. Bergamot, Pink Pepper, Saffron"
                      className="mt-1"
                    />
                  </div>

                  <div>
                    <Label className="text-xs text-black/70">Heart Notes (comma-separated)</Label>
                    <Input
                      value={notes.heart}
                      onChange={(e) => {
                        setNotes({ ...notes, heart: e.target.value });
                        markDirty();
                      }}
                      placeholder="e.g. Damascus Rose, Oud, Jasmine"
                      className="mt-1"
                    />
                  </div>

                  <div>
                    <Label className="text-xs text-black/70">Base Notes (comma-separated)</Label>
                    <Input
                      value={notes.base}
                      onChange={(e) => {
                        setNotes({ ...notes, base: e.target.value });
                        markDirty();
                      }}
                      placeholder="e.g. Amber, Sandalwood, Vanilla, Musk"
                      className="mt-1"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Care products fields */}
          {["SKINCARE", "HAIRCARE", "BODYCARE"].includes(productType) && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-1.5">
                  <Label>Target Skin / Hair Type</Label>
                  <Input
                    value={skinType}
                    onChange={(e) => {
                      setSkinType(e.target.value);
                      markDirty();
                    }}
                    placeholder="e.g. All skin types, Sensitive, Dry, Color-treated"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label>Key Ingredients</Label>
                  <Input
                    value={keyIngredients}
                    onChange={(e) => {
                      setKeyIngredients(e.target.value);
                      markDirty();
                    }}
                    placeholder="e.g. Hyaluronic Acid, Niacinamide, Argan Oil, Shea Butter"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>How To Use / Application Ritual</Label>
                <Textarea
                  rows={3}
                  value={howToUse}
                  onChange={(e) => {
                    setHowToUse(e.target.value);
                    markDirty();
                  }}
                  placeholder="e.g. Apply morning and evening to cleansed skin with gentle upward motions…"
                />
              </div>
            </div>
          )}

          {/* Bundles / Other */}
          {["BUNDLE", "OTHER"].includes(productType) && (
            <div className="space-y-4">
              <p className="text-sm text-black/60">
                {productType === "BUNDLE"
                  ? "Bundle components and savings were configured in Step 3. Component details and savings badges will be automatically rendered on the bundle product page."
                  : "No specialized fields are required for this product type."}
              </p>
            </div>
          )}
        </div>

      {/* Sticky Bottom Save Bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-cream-dark bg-white/95 px-4 py-3 backdrop-blur md:left-16 lg:left-64">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs text-black/60 hidden sm:inline">
              Step {currentStep} of 4: {STEPS[currentStep - 1].label}
            </span>
            {isDirty && (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full">
                Unsaved changes
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {currentStep > 1 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setCurrentStep(currentStep - 1)}
                className="gap-1"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Back
              </Button>
            )}

            {currentStep < 4 ? (
              <Button
                type="button"
                size="sm"
                onClick={() => setCurrentStep(currentStep + 1)}
                className="gap-1 bg-black text-white hover:bg-brown"
              >
                Next <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            ) : null}

            <Button
              type="submit"
              size="sm"
              disabled={isSubmitting}
              className="gap-1.5 bg-gold text-brown font-bold hover:bg-gold/90 shadow-luxury-sm"
            >
              <Save className="h-3.5 w-3.5" />
              {isSubmitting ? "Saving…" : initialData?.id ? "Update Product" : "Publish Product"}
            </Button>
          </div>
        </div>
      </div>
    </form>
  );
}
