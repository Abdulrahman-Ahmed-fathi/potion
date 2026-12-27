"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import toast from "react-hot-toast";
import {
  Package,
  Search,
  Copy,
  Trash2,
  Edit2,
  Check,
  AlertTriangle,
  CheckSquare,
  Square,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatPrice } from "@/lib/utils";
import { getMissingTranslationLanguage } from "@/lib/i18n-content";
import type {
  AdminProductBrand,
  AdminProductCategory,
  AdminProductRow,
} from "./types";
import { useAdminLocale } from "@/components/admin/AdminLocaleProvider";

const ALL = "__all__";

interface ProductsTableClientProps {
  products: AdminProductRow[];
  brands: AdminProductBrand[];
  categories: AdminProductCategory[];
  total: number;
  page: number;
  totalPages: number;
  isOwner: boolean;
}

export function ProductsTableClient({
  products,
  brands,
  categories,
  total,
  page,
  totalPages,
  isOwner,
}: ProductsTableClientProps) {
  const { t } = useAdminLocale();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const [searchInput, setSearchInput] = useState(searchParams.get("search") || "");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [quickEditingVariantId, setQuickEditingVariantId] = useState<string | null>(null);
  const [quickPrice, setQuickPrice] = useState("");
  const [quickStock, setQuickStock] = useState("");
  const [savingQuickEdit, setSavingQuickEdit] = useState(false);

  const selectedType = searchParams.get("type") || ALL;
  const selectedBrand = searchParams.get("brandId") || ALL;
  const selectedCategory = searchParams.get("categoryId") || ALL;
  const selectedStatus = searchParams.get("status") || ALL;

  const updateParams = (updates: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams.toString());
    Object.entries(updates).forEach(([k, v]) => {
      if (!v || v === ALL) params.delete(k);
      else params.set(k, v);
    });
    if (!("page" in updates)) params.delete("page");
    startTransition(() => {
      router.push(`${pathname}?${params.toString()}`);
    });
  };

  const toggleSelect = (id: string) => {
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedIds(next);
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === products.length && products.length > 0) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(products.map((p) => p.id)));
    }
  };

  const handleBulkAction = async (action: "activate" | "deactivate" | "delete") => {
    if (selectedIds.size === 0) return;
    if (action === "delete" && !confirm(`Delete ${selectedIds.size} selected product(s)?`)) {
      return;
    }
    const res = await fetch("/api/admin/products/bulk", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, productIds: Array.from(selectedIds) }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      toast.error(data.error || t("admin.toasts.bulkFailed"));
      return;
    }
    toast.success(t("admin.toasts.bulkComplete", { action }));
    setSelectedIds(new Set());
    router.refresh();
  };

  const handleToggleActive = async (product: AdminProductRow, nextActive: boolean) => {
    const res = await fetch(`/api/admin/products/${product.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: nextActive }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      toast.error(data.error || t("admin.toasts.statusUpdateFailed"));
      return;
    }
    toast.success(nextActive ? t("admin.toasts.publishedNamed", { name: product.name }) : t("admin.toasts.draftNamed", { name: product.name }));
    router.refresh();
  };

  const handleDuplicate = async (product: AdminProductRow) => {
    const res = await fetch(`/api/admin/products/${product.id}/duplicate`, {
      method: "POST",
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      toast.error(data.error || t("admin.toasts.duplicateFailed"));
      return;
    }
    toast.success(t("admin.toasts.duplicatedNamed", { name: product.name }));
    router.refresh();
  };

  const handleDelete = async (product: AdminProductRow) => {
    if (!confirm(`Delete "${product.name}"?`)) return;
    const res = await fetch(`/api/admin/products/${product.id}`, {
      method: "DELETE",
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      toast.error(data.error || t("admin.toasts.deleteFailed"));
      return;
    }
    toast.success(t("admin.toasts.deletedNamed", { name: product.name }));
    router.refresh();
  };

  const startQuickEdit = (v: { id: string; price: number; stock: number }) => {
    setQuickEditingVariantId(v.id);
    setQuickPrice(String(v.price));
    setQuickStock(String(v.stock));
  };

  const saveQuickEdit = async (productId: string, variantId: string) => {
    const price = Number(quickPrice);
    const stock = Number(quickStock);
    if (!Number.isFinite(price) || price <= 0 || !Number.isInteger(stock) || stock < 0) {
      toast.error(t("admin.toasts.quickEditInvalid"));
      return;
    }
    setSavingQuickEdit(true);
    const res = await fetch(`/api/admin/products/${productId}/quick-edit`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ variantId, price, stock }),
    });
    const data = await res.json().catch(() => ({}));
    setSavingQuickEdit(false);
    if (!res.ok) {
      toast.error(data.error || t("admin.toasts.quickEditFailed"));
      return;
    }
    toast.success(t("admin.toasts.variantUpdated"));
    setQuickEditingVariantId(null);
    router.refresh();
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-black/10 bg-white p-4 sm:grid-cols-2 lg:grid-cols-5">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateParams({ search: searchInput.trim() || null });
          }}
          className="relative"
        >
          <Search className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-black/40" />
          <Input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder={t("admin.crud.searchProducts")}
            className="ps-9"
          />
        </form>

        <Select value={selectedType} onValueChange={(v) => updateParams({ type: v })}>
          <SelectTrigger aria-label={t("admin.crud.allTypes")}><SelectValue placeholder={t("admin.crud.allTypes")} /></SelectTrigger>
          <SelectContent className="bg-white">
            <SelectItem value={ALL}>{t("admin.crud.allTypes")}</SelectItem>
            <SelectItem value="PERFUME">{t("admin.crud.perfumes")}</SelectItem>
            <SelectItem value="SKINCARE">{t("admin.crud.skincare")}</SelectItem>
            <SelectItem value="BODY_CARE">{t("admin.crud.bodyCare")}</SelectItem>
            <SelectItem value="GIFT_SET">{t("admin.crud.giftSets")}</SelectItem>
            <SelectItem value="BUNDLE">{t("admin.crud.bundles")}</SelectItem>
          </SelectContent>
        </Select>

        <Select value={selectedBrand} onValueChange={(v) => updateParams({ brandId: v })}>
          <SelectTrigger aria-label={t("admin.crud.allBrands")}><SelectValue placeholder={t("admin.crud.allBrands")} /></SelectTrigger>
          <SelectContent className="bg-white">
            <SelectItem value={ALL}>{t("admin.crud.allBrands")}</SelectItem>
            {brands.map((b) => (
              <SelectItem key={b.id} value={b.id}>
                {b.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={selectedCategory} onValueChange={(v) => updateParams({ categoryId: v })}>
          <SelectTrigger aria-label={t("admin.crud.allCategories")}><SelectValue placeholder={t("admin.crud.allCategories")} /></SelectTrigger>
          <SelectContent className="bg-white">
            <SelectItem value={ALL}>{t("admin.crud.allCategories")}</SelectItem>
            {categories.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={selectedStatus} onValueChange={(v) => updateParams({ status: v })}>
          <SelectTrigger aria-label={t("admin.crud.allStatuses")}><SelectValue placeholder={t("admin.crud.allStatuses")} /></SelectTrigger>
          <SelectContent className="bg-white">
            <SelectItem value={ALL}>{t("admin.crud.allStatuses")}</SelectItem>
            <SelectItem value="active">{t("admin.crud.published")}</SelectItem>
            <SelectItem value="draft">{t("admin.crud.draftHidden")}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {selectedIds.size > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/20 bg-primary/5 px-4 py-2.5 text-xs">
          <span className="font-semibold text-primary">
            {selectedIds.size} selected
          </span>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" onClick={() => handleBulkAction("activate")}>
              Publish Selected
            </Button>
            <Button size="sm" variant="outline" onClick={() => handleBulkAction("deactivate")}>
              Move to Draft
            </Button>
            {isOwner && (
              <Button size="sm" variant="destructive" onClick={() => handleBulkAction("delete")}>
                Delete Selected
              </Button>
            )}
          </div>
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-black/10 bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-10">
                <button type="button" onClick={toggleSelectAll} aria-label={t("admin.ui.selectAllAria")}>
                  {selectedIds.size === products.length && products.length > 0 ? (
                    <CheckSquare className="h-4 w-4 text-primary" />
                  ) : (
                    <Square className="h-4 w-4 text-black/40" />
                  )}
                </button>
              </TableHead>
              <TableHead>{t("admin.crud.product")}</TableHead>
              <TableHead>{t("admin.crud.typeBrand")}</TableHead>
              <TableHead>{t("admin.crud.priceStock")}</TableHead>
              <TableHead>{t("admin.crud.visibility")}</TableHead>
              <TableHead className="text-end">{t("admin.crud.actions")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {products.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="py-12 text-center text-sm text-black/50">
                  <Package className="mx-auto mb-2 h-8 w-8 text-black/25" />
                  {t("admin.crud.noProductsFilter")}
                </TableCell>
              </TableRow>
            ) : (
              products.map((product) => {
                const defaultVariant =
                  product.variants.find((v) => v.isDefault) || product.variants[0];
                const isBundle = product.type === "BUNDLE";
                const effectiveStock = isBundle
                  ? product.bundleStock ?? product.stock
                  : product.stock;
                const isLowStock = !isBundle && effectiveStock <= product.lowStockThreshold;

                return (
                  <TableRow key={product.id} className={isPending ? "opacity-60" : undefined}>
                    <TableCell>
                      <button
                        type="button"
                        onClick={() => toggleSelect(product.id)}
                        aria-label={`Select ${product.name}`}
                      >
                        {selectedIds.has(product.id) ? (
                          <CheckSquare className="h-4 w-4 text-primary" />
                        ) : (
                          <Square className="h-4 w-4 text-black/40" />
                        )}
                      </button>
                    </TableCell>

                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-black/10 bg-black/[0.03]">
                          <Image
                            src={product.imageUrl}
                            alt={product.name}
                            fill
                            className="object-cover"
                            sizes="48px"
                          />
                        </div>
                        <div className="min-w-0">
                          <Link
                            href={`/admin/products/${product.id}/edit`}
                            className="block truncate font-semibold text-ink hover:text-primary hover:underline"
                          >
                            {product.name}
                          </Link>
                          <p className="truncate font-mono text-black/70 text-caption">
                            /{product.slug}
                          </p>
                          {(() => {
                            const missing = getMissingTranslationLanguage(product);
                            if (!missing) return null;
                            return (
                              <span className="mt-1 inline-flex items-center rounded bg-slate-100 px-1.5 py-0.5 font-medium text-slate-700 text-caption">
                                {missing === "ar" ? "Missing AR" : "Missing EN"}
                              </span>
                            );
                          })()}
                          {isBundle && product.bundlePricing?.needsReview && (
                            <p className="mt-1 inline-flex items-center gap-1 rounded bg-amber-100 px-1.5 py-0.5 font-semibold text-amber-800 text-caption">
                              <AlertTriangle className="h-3 w-3" />
                              Component price changed — review bundle price
                            </p>
                          )}
                          {isBundle &&
                            product.outOfStockComponents &&
                            product.outOfStockComponents.length > 0 && (
                              <p className="mt-1 font-medium text-red-600 text-caption">
                                Unavailable — out of stock:{" "}
                                {product.outOfStockComponents
                                  .map((c) =>
                                    c.variantSize
                                      ? `${c.productName} (${c.variantSize})`
                                      : c.productName
                                  )
                                  .join(", ")}
                              </p>
                            )}
                        </div>
                      </div>
                    </TableCell>

                    <TableCell className="text-xs">
                      <span className="inline-block rounded bg-black/5 px-2 py-0.5 font-medium">
                        {product.type}
                      </span>
                      {product.brand && (
                        <p className="mt-1 text-black/60">{product.brand.name}</p>
                      )}
                    </TableCell>

                    <TableCell className="text-xs">
                      {defaultVariant && quickEditingVariantId === defaultVariant.id ? (
                        <div className="flex items-center gap-1.5">
                          <Input
                            type="number"
                            value={quickPrice}
                            onChange={(e) => setQuickPrice(e.target.value)}
                            className="h-7 w-20 text-xs"
                          />
                          {!isBundle && (
                            <Input
                              type="number"
                              value={quickStock}
                              onChange={(e) => setQuickStock(e.target.value)}
                              className="h-7 w-16 text-xs"
                            />
                          )}
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-7 w-7 text-emerald-700"
                            disabled={savingQuickEdit}
                            onClick={() => saveQuickEdit(product.id, defaultVariant.id)}
                          >
                            <Check className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-7 w-7"
                            onClick={() => setQuickEditingVariantId(null)}
                          >
                            <X className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      ) : (
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-1.5">
                            <span className="font-semibold text-ink">
                              {formatPrice(product.price)}
                            </span>
                            {defaultVariant && !isBundle && (
                              <button
                                type="button"
                                onClick={() => startQuickEdit(defaultVariant)}
                                className="text-black/40 hover:text-primary"
                                title={t("admin.ui.quickEditTitle")}
                              >
                                <Edit2 className="h-3 w-3" />
                              </button>
                            )}
                          </div>
                          {isBundle && product.bundlePricing && (
                            <p className="text-emerald-700 text-caption">
                              Save {formatPrice(product.bundlePricing.savingsAmount)} (
                              {product.bundlePricing.savingsPercent}%)
                            </p>
                          )}
                          <p
                            className={
                              isLowStock
                                ? "font-semibold text-amber-700"
                                : "text-black/60"
                            }
                          >
                            Stock: {effectiveStock}
                            {isLowStock ? ` (≤ ${product.lowStockThreshold})` : ""}
                          </p>
                        </div>
                      )}
                    </TableCell>

                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Switch
                          aria-label={product.name}
                          checked={product.isActive}
                          onCheckedChange={(checked) => handleToggleActive(product, checked)}
                        />
                        {product.isActive ? (
                          <span className="rounded-full bg-emerald-100 px-2 py-0.5 font-semibold text-emerald-800 text-caption">
                            Published
                          </span>
                        ) : (
                          <div className="flex items-center gap-1.5">
                            <span className="rounded-full bg-amber-100 px-2 py-0.5 font-semibold text-amber-800 text-caption">
                              Draft (hidden)
                            </span>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              className="h-6 px-2 text-caption"
                              onClick={() => handleToggleActive(product, true)}
                            >
                              Publish
                            </Button>
                          </div>
                        )}
                      </div>
                    </TableCell>

                    <TableCell className="text-end">
                      <div className="flex items-center justify-end gap-1">
                        <Link
                          href={`/admin/products/${product.id}/edit`}
                          className="rounded-md p-1.5 text-black/60 hover:bg-black/5 hover:text-primary"
                          title={t("admin.ui.editTitle")}
                        >
                          <Edit2 className="h-4 w-4" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleDuplicate(product)}
                          className="rounded-md p-1.5 text-black/60 hover:bg-black/5 hover:text-primary"
                          title={t("admin.ui.duplicateTitle")}
                        >
                          <Copy className="h-4 w-4" />
                        </button>
                        {isOwner && (
                          <button
                            type="button"
                            onClick={() => handleDelete(product)}
                            className="rounded-md p-1.5 text-black/60 hover:bg-red-50 hover:text-red-600"
                            title={t("admin.ui.deleteTitle")}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-black/60">
          <span>
            Showing page {page} of {totalPages} ({total} total)
          </span>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={page <= 1}
              onClick={() => updateParams({ page: String(page - 1) })}
            >
              Previous
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={page >= totalPages}
              onClick={() => updateParams({ page: String(page + 1) })}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
