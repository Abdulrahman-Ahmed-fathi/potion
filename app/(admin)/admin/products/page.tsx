"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import toast from "react-hot-toast";
import {
  Package,
  Plus,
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
import { fetchJson, fetchList } from "@/lib/api-client";
import type { ProductType } from "@/lib/validations";

interface Brand {
  id: string;
  name: string;
  isOwn: boolean;
}

interface Category {
  id: string;
  name: string;
}

interface Variant {
  id: string;
  size: string;
  price: number;
  stock: number;
  isDefault: boolean;
}

interface Product {
  id: string;
  name: string;
  slug: string;
  type: ProductType;
  price: number;
  comparePrice?: number | null;
  stock: number;
  imageUrl: string;
  isActive: boolean;
  isFeatured: boolean;
  isBestSeller: boolean;
  isNew: boolean;
  brand?: { id: string; name: string; isOwn: boolean } | null;
  category?: { id: string; name: string } | null;
  variants: Variant[];
  bundlePricing?: {
    regularTotal: number;
    bundlePrice: number;
    savingsAmount: number;
    savingsPercent: number;
    needsReview: boolean;
  };
  bundleStock?: number;
}

const ALL = "__all__";

export default function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Pagination
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  // Filters
  const [search, setSearch] = useState("");
  const [selectedType, setSelectedType] = useState<string>(ALL);
  const [selectedBrand, setSelectedBrand] = useState<string>(ALL);
  const [selectedCategory, setSelectedCategory] = useState<string>(ALL);
  const [selectedStatus, setSelectedStatus] = useState<string>(ALL);

  // Selection
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Inline Quick Edit state
  const [quickEditingVariantId, setQuickEditingVariantId] = useState<string | null>(null);
  const [quickPrice, setQuickPrice] = useState<string>("");
  const [quickStock, setQuickStock] = useState<string>("");
  const [savingQuickEdit, setSavingQuickEdit] = useState(false);

  const fetchProducts = useCallback(() => {
    setLoading(true);
    setError(null);
    const params = new URLSearchParams();
    params.set("page", String(page));
    params.set("limit", "20");
    if (search.trim()) params.set("search", search.trim());
    if (selectedType !== ALL) params.set("type", selectedType);
    if (selectedBrand !== ALL) params.set("brandId", selectedBrand);
    if (selectedCategory !== ALL) params.set("categoryId", selectedCategory);
    if (selectedStatus !== ALL) params.set("active", selectedStatus);

    fetchJson<{ products: Product[]; total: number; totalPages: number }>(
      `/api/admin/products?${params.toString()}`,
      undefined,
      "Failed to load products"
    )
      .then((data) => {
        setProducts(data.products || []);
        setTotal(data.total || 0);
        setTotalPages(data.totalPages || 1);
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, [page, search, selectedType, selectedBrand, selectedCategory, selectedStatus]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  useEffect(() => {
    fetchList<Brand>("/api/admin/brands", "Brands").then(setBrands).catch(() => {});
    fetchList<Category>("/api/admin/categories", "Categories").then(setCategories).catch(() => {});
  }, []);

  // Summary Metrics
  const metrics = useMemo(() => {
    const total = products.length;
    let lowStockCount = 0;
    let totalStockUnits = 0;
    let bundlesCount = 0;

    for (const p of products) {
      const stock = p.type === "BUNDLE" ? p.bundleStock ?? p.stock : p.stock;
      totalStockUnits += stock;
      if (stock <= 3) lowStockCount++;
      if (p.type === "BUNDLE") bundlesCount++;
    }

    return { total, lowStockCount, totalStockUnits, bundlesCount };
  }, [products]);

  // Bulk Selection
  const toggleSelectAll = () => {
    if (selectedIds.size === products.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(products.map((p) => p.id)));
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleBulkAction = async (action: "activate" | "deactivate") => {
    if (selectedIds.size === 0) return;
    try {
      await fetchJson(
        "/api/admin/products/bulk",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            productIds: Array.from(selectedIds),
            action,
          }),
        },
        `Failed to ${action} products`
      );
      toast.success(
        `${selectedIds.size} product${selectedIds.size > 1 ? "s" : ""} ${
          action === "activate" ? "activated" : "deactivated"
        }`
      );
      setSelectedIds(new Set());
      fetchProducts();
    } catch (err: unknown) {
      toast.error((err as Error).message || "Failed to update products");
    }
  };

  // Duplicate Product
  const duplicateProduct = async (id: string, name: string) => {
    try {
      await fetchJson(
        `/api/admin/products/${id}/duplicate`,
        { method: "POST" },
        "Failed to duplicate"
      );
      toast.success(`Created duplicate of "${name}"`);
      fetchProducts();
    } catch (err: unknown) {
      toast.error((err as Error).message || "Failed to duplicate");
    }
  };

  // Toggle Single Field
  const toggleField = async (id: string, field: "isActive" | "isFeatured" | "isBestSeller", value: boolean) => {
    try {
      await fetchJson(
        `/api/admin/products/${id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ [field]: value }),
        },
        "Failed to update"
      );
      setProducts((prev) =>
        prev.map((p) => (p.id === id ? { ...p, [field]: value } : p))
      );
      toast.success("Updated");
    } catch (err: unknown) {
      toast.error((err as Error).message || "Failed to update");
    }
  };

  // Delete Product
  const deleteProduct = async (id: string, name: string) => {
    if (!confirm(`Delete product "${name}"?`)) return;
    try {
      const data = await fetchJson<{ softDeleted?: boolean }>(
        `/api/admin/products/${id}`,
        { method: "DELETE" },
        "Failed to delete"
      );
      toast.success(data.softDeleted ? "Product deactivated (it has orders)" : "Product deleted");
      fetchProducts();
    } catch (err: unknown) {
      toast.error((err as Error).message || "Failed to delete");
    }
  };

  // Start Inline Edit
  const startQuickEdit = (variant: Variant) => {
    setQuickEditingVariantId(variant.id);
    setQuickPrice(String(variant.price));
    setQuickStock(String(variant.stock));
  };

  // Save Inline Edit
  const saveQuickEdit = async (productId: string, variantId: string) => {
    const priceNum = parseFloat(quickPrice);
    const stockNum = parseInt(quickStock);
    if (!priceNum || priceNum <= 0) {
      toast.error("Valid positive price required");
      return;
    }
    if (isNaN(stockNum) || stockNum < 0) {
      toast.error("Valid stock quantity required");
      return;
    }

    setSavingQuickEdit(true);
    try {
      await fetchJson(
        `/api/admin/products/${productId}/quick-edit`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ variantId, price: priceNum, stock: stockNum }),
        },
        "Failed to update price/stock"
      );
      toast.success("Price & stock updated");
      setQuickEditingVariantId(null);
      fetchProducts();
    } catch (err: unknown) {
      toast.error((err as Error).message || "Failed to update price/stock");
    } finally {
      setSavingQuickEdit(false);
    }
  };

  return (
    <div className="space-y-6 pb-20">
      {/* Top Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-black font-sans font-bold tracking-tight flex items-center gap-2">
            <Package className="h-6 w-6 text-primary" />
            Products & Bundles
          </h1>
          <p className="text-sm text-black/60 mt-0.5">
            Manage POTION line, partner brands, and special bundles with live inventory.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button asChild className="bg-black text-white hover:bg-primary gap-1.5 shadow-luxury-sm">
            <Link href="/admin/products/new">
              <Plus className="h-4 w-4" /> Add Product
            </Link>
          </Button>
        </div>
      </div>

      {/* Metrics Banner */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="rounded-xl border border-line bg-white p-4 shadow-luxury-sm">
          <p className="text-xs text-black/50">Total Catalog</p>
          <p className="text-2xl font-bold text-black mt-1 font-sans font-bold">{metrics.total}</p>
        </div>

        <div className="rounded-xl border border-line bg-white p-4 shadow-luxury-sm">
          <p className="text-xs text-black/50">Total Units in Stock</p>
          <p className="text-2xl font-bold text-black mt-1 font-sans font-bold">{metrics.totalStockUnits}</p>
        </div>

        <div className="rounded-xl border border-line bg-white p-4 shadow-luxury-sm">
          <p className="text-xs text-black/50">Active Bundles</p>
          <p className="text-2xl font-bold text-primary mt-1 font-sans font-bold">{metrics.bundlesCount}</p>
        </div>

        <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 shadow-luxury-sm">
          <p className="text-xs text-amber-800 font-medium">Low Stock (≤ 3 left)</p>
          <p className="text-2xl font-bold text-amber-900 mt-1 font-sans font-bold">{metrics.lowStockCount}</p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="rounded-2xl border border-line bg-white p-4 shadow-luxury-sm space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3">
          <div className="relative md:col-span-2">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-black/40" />
            <Input
              placeholder="Search by name, description or brand…"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="pl-9 h-9 text-xs"
            />
          </div>

          <div>
            <Select
              value={selectedType}
              onValueChange={(v) => {
                setSelectedType(v);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-9 text-xs bg-white">
                <SelectValue placeholder="All Types" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>All Product Types</SelectItem>
                <SelectItem value="PERFUME">Perfumes</SelectItem>
                <SelectItem value="SKINCARE">Skincare</SelectItem>
                <SelectItem value="HAIRCARE">Haircare</SelectItem>
                <SelectItem value="BODYCARE">Body Care</SelectItem>
                <SelectItem value="BUNDLE">Bundles</SelectItem>
                <SelectItem value="OTHER">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Select
              value={selectedBrand}
              onValueChange={(v) => {
                setSelectedBrand(v);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-9 text-xs bg-white">
                <SelectValue placeholder="All Brands" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>All Brands</SelectItem>
                {brands.map((b) => (
                  <SelectItem key={b.id} value={b.id}>
                    {b.name} {b.isOwn ? "(POTION)" : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Select
              value={selectedCategory}
              onValueChange={(v) => {
                setSelectedCategory(v);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-9 text-xs bg-white">
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>All Categories</SelectItem>
                {categories.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Select
              value={selectedStatus}
              onValueChange={(v) => {
                setSelectedStatus(v);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-9 text-xs bg-white">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>All Statuses</SelectItem>
                <SelectItem value="true">Active Only</SelectItem>
                <SelectItem value="false">Inactive Only</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Bulk Action Sticky/Action Bar */}
      {selectedIds.size > 0 && (
        <div className="rounded-xl border border-line bg-primary/10 p-3 flex items-center justify-between shadow-luxury-sm">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-primary">
              {selectedIds.size} product{selectedIds.size > 1 ? "s" : ""} selected
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => handleBulkAction("activate")}
              className="text-xs h-8 bg-white"
            >
              Activate
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => handleBulkAction("deactivate")}
              className="text-xs h-8 bg-white"
            >
              Deactivate
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setSelectedIds(new Set())}
              className="text-xs h-8"
            >
              Cancel
            </Button>
          </div>
        </div>
      )}

      {/* Error banner */}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      {/* Products Table */}
      <div className="rounded-2xl border border-line bg-white shadow-luxury overflow-hidden">
        {loading && <div className="p-12 text-center text-sm text-black/50">Loading products…</div>}

        {!loading && products.length === 0 && (
          <div className="p-12 text-center text-sm text-black/50">
            No products match the selected filters.
          </div>
        )}

        {!loading && products.length > 0 && (
          <Table>
            <TableHeader className="bg-canvas/40">
              <TableRow>
                <TableHead className="w-10">
                  <button
                    type="button"
                    onClick={toggleSelectAll}
                    className="text-black/60 hover:text-black"
                  >
                    {selectedIds.size === products.length ? (
                      <CheckSquare className="h-4 w-4 text-primary" />
                    ) : (
                      <Square className="h-4 w-4" />
                    )}
                  </button>
                </TableHead>
                <TableHead className="w-14">Image</TableHead>
                <TableHead>Product</TableHead>
                <TableHead>Type & Brand</TableHead>
                <TableHead>Price & Stock (Quick Edit)</TableHead>
                <TableHead className="text-center">Active</TableHead>
                <TableHead className="text-center">Featured</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {products.map((p) => {
                const isSelected = selectedIds.has(p.id);
                const defaultVariant =
                  p.variants.find((v) => v.isDefault) || p.variants[0];
                const totalStock = p.type === "BUNDLE" ? p.bundleStock ?? p.stock : p.stock;
                const isLowStock = totalStock <= 3;
                const isEditingThis = defaultVariant && quickEditingVariantId === defaultVariant.id;

                return (
                  <TableRow
                    key={p.id}
                    className={`hover:bg-canvas/20 ${isSelected ? "bg-primary/5" : ""}`}
                  >
                    <TableCell>
                      <button
                        type="button"
                        onClick={() => toggleSelect(p.id)}
                        className="text-black/60 hover:text-black"
                      >
                        {isSelected ? (
                          <CheckSquare className="h-4 w-4 text-primary" />
                        ) : (
                          <Square className="h-4 w-4" />
                        )}
                      </button>
                    </TableCell>

                    <TableCell>
                      <div className="relative h-12 w-12 overflow-hidden rounded-lg border border-line bg-canvas/30">
                        {p.imageUrl ? (
                          <Image
                            src={p.imageUrl}
                            alt={p.name}
                            fill
                            className="object-cover"
                          />
                        ) : (
                          <div className="h-full w-full flex items-center justify-center text-black/30">
                            <Package className="h-5 w-5" />
                          </div>
                        )}
                      </div>
                    </TableCell>

                    <TableCell>
                      <div className="space-y-0.5">
                        <Link
                          href={`/admin/products/${p.id}/edit`}
                          className="font-semibold text-black hover:text-primary transition-colors line-clamp-1"
                        >
                          {p.name}
                        </Link>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[11px] text-black/50 font-mono">/{p.slug}</span>
                          {p.bundlePricing?.needsReview && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800">
                              <AlertTriangle className="h-3 w-3" /> Needs Review
                            </span>
                          )}
                        </div>
                      </div>
                    </TableCell>

                    <TableCell>
                      <div className="space-y-1">
                        <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-blush/50 text-black/70">
                          {p.type}
                        </span>
                        <p className="text-xs text-black/60 flex items-center gap-1">
                          {p.brand ? (
                            <>
                              {p.brand.name}
                              {p.brand.isOwn && (
                                <span className="text-[9px] font-bold text-primary bg-primary/15 px-1 rounded">
                                  POTION
                                </span>
                              )}
                            </>
                          ) : (
                            <span className="text-black/40">—</span>
                          )}
                        </p>
                      </div>
                    </TableCell>

                    <TableCell>
                      {p.type === "BUNDLE" ? (
                        <div className="space-y-0.5">
                          <div className="flex items-baseline gap-1.5">
                            <span className="text-sm font-bold text-black">
                              {formatPrice(p.price)}
                            </span>
                            {p.bundlePricing && (
                              <span className="text-xs line-through text-black/40">
                                {formatPrice(p.bundlePricing.regularTotal)}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <span
                              className={`text-[11px] font-bold px-1.5 py-0.5 rounded ${
                                totalStock > 0
                                  ? "bg-emerald-100 text-emerald-800"
                                  : "bg-red-100 text-red-700"
                              }`}
                            >
                              {totalStock} in stock (derived)
                            </span>
                          </div>
                        </div>
                      ) : isEditingThis ? (
                        <div className="flex items-center gap-1.5">
                          <Input
                            type="number"
                            value={quickPrice}
                            onChange={(e) => setQuickPrice(e.target.value)}
                            className="w-16 h-7 text-xs text-right"
                            title="Price"
                          />
                          <span className="text-[10px] text-black/50">EGP</span>
                          <Input
                            type="number"
                            value={quickStock}
                            onChange={(e) => setQuickStock(e.target.value)}
                            className="w-14 h-7 text-xs text-center"
                            title="Stock"
                          />
                          <Button
                            size="sm"
                            onClick={() => saveQuickEdit(p.id, defaultVariant.id)}
                            disabled={savingQuickEdit}
                            className="h-7 w-7 p-0 bg-emerald-600 hover:bg-emerald-700 text-white"
                          >
                            <Check className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setQuickEditingVariantId(null)}
                            className="h-7 w-7 p-0"
                          >
                            <X className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between gap-3 group">
                          <div>
                            <span className="text-sm font-semibold text-black">
                              {formatPrice(p.price)}
                            </span>
                            <div className="flex items-center gap-1.5 mt-0.5">
                              <span
                                className={`text-[11px] font-bold px-1.5 py-0.5 rounded ${
                                  totalStock === 0
                                    ? "bg-red-100 text-red-700 font-extrabold"
                                    : isLowStock
                                    ? "bg-amber-100 text-amber-800 font-bold"
                                    : "text-black/60"
                                }`}
                              >
                                {totalStock === 0 ? "Out of stock" : `${totalStock} in stock`}
                              </span>
                              {p.variants.length > 1 && (
                                <span className="text-[10px] text-black/40">
                                  ({p.variants.length} sizes)
                                </span>
                              )}
                            </div>
                          </div>
                          {defaultVariant && (
                            <button
                              type="button"
                              onClick={() => startQuickEdit(defaultVariant)}
                              className="opacity-0 group-hover:opacity-100 transition-opacity p-1 text-black/40 hover:text-black rounded"
                              title="Quick edit price & stock"
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      )}
                    </TableCell>

                    <TableCell className="text-center">
                      <Switch
                        checked={p.isActive}
                        onCheckedChange={(val) => toggleField(p.id, "isActive", val)}
                        aria-label={`Toggle active for ${p.name}`}
                      />
                    </TableCell>

                    <TableCell className="text-center">
                      <Switch
                        checked={p.isFeatured}
                        onCheckedChange={(val) => toggleField(p.id, "isFeatured", val)}
                        aria-label={`Toggle featured for ${p.name}`}
                      />
                    </TableCell>

                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          asChild
                          className="h-8 w-8 p-0 text-black/60 hover:text-black"
                          title="Edit Product"
                        >
                          <Link href={`/admin/products/${p.id}/edit`}>
                            <Edit2 className="h-4 w-4" />
                          </Link>
                        </Button>

                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => duplicateProduct(p.id, p.name)}
                          className="h-8 w-8 p-0 text-black/60 hover:text-black"
                          title="Duplicate Product"
                        >
                          <Copy className="h-4 w-4" />
                        </Button>

                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => deleteProduct(p.id, p.name)}
                          className="h-8 w-8 p-0 text-red-500 hover:text-red-700 hover:bg-red-50"
                          title="Delete Product"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}

        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-line px-6 py-4 bg-surface">
            <span className="text-xs text-muted">
              Showing {(page - 1) * 20 + 1}–{Math.min(page * 20, total)} of {total} products
            </span>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="h-8 rounded-lg border-line text-xs"
              >
                Previous
              </Button>
              <span className="text-xs font-medium text-ink px-2">
                Page {page} of {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                className="h-8 rounded-lg border-line text-xs"
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
