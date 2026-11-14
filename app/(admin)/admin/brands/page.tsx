"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import toast from "react-hot-toast";
import {
  Sparkles,
  Plus,
  ArrowUp,
  ArrowDown,
  Trash2,
  Edit2,
  X,
  ShieldCheck,
  Building2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { ImageUpload } from "@/components/admin/ImageUpload";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { slugOrFallback } from "@/lib/utils";
import { fetchJson, fetchList } from "@/lib/api-client";

interface Brand {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  description: string | null;
  isOwn: boolean;
  isActive: boolean;
  sortOrder: number;
  _count?: { products: number };
}

export default function AdminBrandsPage() {
  const [brands, setBrands] = useState<Brand[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // New Brand Form State
  const [showAddForm, setShowAddForm] = useState(false);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [description, setDescription] = useState("");
  const [isOwn, setIsOwn] = useState(false);
  const [isActive, setIsActive] = useState(true);

  // Edit State
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editSlug, setEditSlug] = useState("");
  const [editLogoUrl, setEditLogoUrl] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editIsOwn, setEditIsOwn] = useState(false);
  const [editIsActive, setEditIsActive] = useState(true);

  const fetchBrands = () => {
    setLoading(true);
    setLoadError(null);
    fetchList<Brand>("/api/admin/brands", "Failed to load brands")
      .then(setBrands)
      .catch((e: Error) => setLoadError(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchBrands();
  }, []);

  const handleNameChange = (val: string) => {
    setName(val);
    setSlug(slugOrFallback(val, "brand"));
  };

  const addBrand = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Brand name is required");
      return;
    }
    setSaving(true);
    try {
      await fetchJson(
        "/api/admin/brands",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: name.trim(),
            slug: slug.trim() || slugOrFallback(name, "brand"),
            logoUrl: logoUrl.trim() || null,
            description: description.trim() || null,
            isOwn,
            isActive,
            sortOrder: brands.length,
          }),
        },
        "Failed to create brand"
      );
      toast.success("Brand created successfully");
      setName("");
      setSlug("");
      setLogoUrl("");
      setDescription("");
      setIsOwn(false);
      setIsActive(true);
      setShowAddForm(false);
      fetchBrands();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (brand: Brand) => {
    setEditingId(brand.id);
    setEditName(brand.name);
    setEditSlug(brand.slug);
    setEditLogoUrl(brand.logoUrl || "");
    setEditDescription(brand.description || "");
    setEditIsOwn(brand.isOwn);
    setEditIsActive(brand.isActive);
  };

  const saveEdit = async (id: string) => {
    if (!editName.trim()) {
      toast.error("Brand name is required");
      return;
    }
    setSaving(true);
    try {
      await fetchJson(
        `/api/admin/brands/${id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: editName.trim(),
            slug: editSlug.trim() || slugOrFallback(editName, "brand"),
            logoUrl: editLogoUrl.trim() || null,
            description: editDescription.trim() || null,
            isOwn: editIsOwn,
            isActive: editIsActive,
          }),
        },
        "Failed to update brand"
      );
      toast.success("Brand updated successfully");
      setEditingId(null);
      fetchBrands();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (brand: Brand) => {
    try {
      await fetchJson(
        `/api/admin/brands/${brand.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ isActive: !brand.isActive }),
        },
        "Failed to toggle status"
      );
      setBrands((prev) =>
        prev.map((b) => (b.id === brand.id ? { ...b, isActive: !b.isActive } : b))
      );
      toast.success(brand.isActive ? "Brand deactivated" : "Brand activated");
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const deleteBrand = async (brand: Brand) => {
    const productCount = brand._count?.products || 0;
    if (productCount > 0) {
      const confirmDeactivate = confirm(
        `"${brand.name}" has ${productCount} assigned product(s) and cannot be deleted directly.\n\nWould you like to deactivate this brand instead?`
      );
      if (confirmDeactivate) {
        await toggleActive(brand);
      }
      return;
    }

    if (!confirm(`Are you sure you want to permanently delete brand "${brand.name}"?`)) {
      return;
    }

    try {
      await fetchJson(
        `/api/admin/brands/${brand.id}`,
        { method: "DELETE" },
        "Failed to delete brand"
      );
      toast.success("Brand deleted");
      fetchBrands();
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const moveOrder = async (index: number, direction: "up" | "down") => {
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= brands.length) return;

    const newBrands = [...brands];
    const temp = newBrands[index];
    newBrands[index] = newBrands[targetIndex];
    newBrands[targetIndex] = temp;

    const updatedItems = newBrands.map((b, idx) => ({ id: b.id, sortOrder: idx }));
    setBrands(newBrands);

    try {
      await fetchJson(
        "/api/admin/brands/reorder",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ items: updatedItems }),
        },
        "Failed to save brand order"
      );
    } catch (err) {
      toast.error((err as Error).message);
      fetchBrands();
    }
  };

  return (
    <div className="space-y-6 pb-20">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-black font-display tracking-tight flex items-center gap-2">
            <Sparkles className="h-6 w-6 text-gold" />
            Brands
          </h1>
          <p className="text-sm text-black/60 mt-1">
            Manage POTION house brand and original partner brands (Musal Assaf, Abraq, etc.).
          </p>
        </div>
        <Button
          onClick={() => setShowAddForm(!showAddForm)}
          className="bg-black text-white hover:bg-brown transition-colors gap-2 self-start sm:self-auto"
        >
          {showAddForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          {showAddForm ? "Cancel" : "Add Brand"}
        </Button>
      </div>

      {loadError && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 flex items-center justify-between">
          <span>{loadError}</span>
          <Button variant="outline" size="sm" onClick={fetchBrands}>
            Retry
          </Button>
        </div>
      )}

      {/* Add Brand Accordion / Panel */}
      {showAddForm && (
        <form
          onSubmit={addBrand}
          className="rounded-2xl border border-cream-dark bg-white p-6 shadow-luxury space-y-5"
        >
          <h2 className="text-lg font-semibold text-black">New Brand</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-2">
              <Label htmlFor="brand-name">Brand Name *</Label>
              <Input
                id="brand-name"
                placeholder="e.g. Musal Assaf, Abraq"
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="brand-slug">URL Slug *</Label>
              <Input
                id="brand-slug"
                placeholder="e.g. musal-assaf"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2 md:col-span-2">
              <ImageUpload
                label="Brand Logo"
                value={logoUrl}
                onChange={setLogoUrl}
                aspectClass="h-20 w-20"
              />
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="brand-desc">Description</Label>
              <Input
                id="brand-desc"
                placeholder="Short brand story or overview"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div className="flex items-center justify-between rounded-xl border border-cream-dark p-4 bg-cream/30">
              <div>
                <p className="text-sm font-medium text-black">POTION Own Line</p>
                <p className="text-xs text-black/50">
                  Enable if this is POTION manufactured house collection
                </p>
              </div>
              <Switch checked={isOwn} onCheckedChange={setIsOwn} />
            </div>

            <div className="flex items-center justify-between rounded-xl border border-cream-dark p-4 bg-cream/30">
              <div>
                <p className="text-sm font-medium text-black">Active Status</p>
                <p className="text-xs text-black/50">
                  Inactive brands are hidden from storefront navigation and brand grids
                </p>
              </div>
              <Switch checked={isActive} onCheckedChange={setIsActive} />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowAddForm(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Creating…" : "Create Brand"}
            </Button>
          </div>
        </form>
      )}

      {/* Brands List Table */}
      <div className="rounded-2xl border border-cream-dark bg-white shadow-luxury overflow-hidden">
        {loading && (
          <div className="p-8 text-center text-sm text-black/50">Loading brands…</div>
        )}

        {!loading && brands.length === 0 && (
          <div className="p-8 text-center text-sm text-black/50">
            No brands found. Click &quot;Add Brand&quot; above to create one.
          </div>
        )}

        {!loading && brands.length > 0 && (
          <Table>
            <TableHeader className="bg-cream/40">
              <TableRow>
                <TableHead className="w-12 text-center">Order</TableHead>
                <TableHead className="w-16">Logo</TableHead>
                <TableHead>Brand Name</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Products</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {brands.map((b, idx) => {
                const isEditing = editingId === b.id;
                const productCount = b._count?.products || 0;

                if (isEditing) {
                  return (
                    <TableRow key={b.id} className="bg-gold/5">
                      <TableCell colSpan={7} className="p-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="space-y-1">
                            <Label className="text-xs">Name</Label>
                            <Input
                              value={editName}
                              onChange={(e) => setEditName(e.target.value)}
                              className="h-9"
                            />
                          </div>
                          <div className="space-y-1">
                            <Label className="text-xs">Slug</Label>
                            <Input
                              value={editSlug}
                              onChange={(e) => setEditSlug(e.target.value)}
                              className="h-9"
                            />
                          </div>
                          <div className="md:col-span-2 space-y-1">
                            <ImageUpload
                              label="Brand Logo"
                              value={editLogoUrl}
                              onChange={setEditLogoUrl}
                              aspectClass="h-20 w-20"
                            />
                          </div>
                          <div className="md:col-span-2 space-y-1">
                            <Label className="text-xs">Description</Label>
                            <Input
                              value={editDescription}
                              onChange={(e) => setEditDescription(e.target.value)}
                              className="h-9"
                            />
                          </div>
                          <div className="flex items-center gap-3">
                            <Switch
                              id={`edit-own-${b.id}`}
                              checked={editIsOwn}
                              onCheckedChange={setEditIsOwn}
                            />
                            <Label htmlFor={`edit-own-${b.id}`} className="text-xs cursor-pointer">
                              POTION Own Line
                            </Label>
                          </div>
                          <div className="flex items-center gap-3">
                            <Switch
                              id={`edit-active-${b.id}`}
                              checked={editIsActive}
                              onCheckedChange={setEditIsActive}
                            />
                            <Label htmlFor={`edit-active-${b.id}`} className="text-xs cursor-pointer">
                              Active
                            </Label>
                          </div>
                          <div className="md:col-span-2 flex justify-end gap-2 pt-2">
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => setEditingId(null)}
                            >
                              Cancel
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              disabled={saving}
                              onClick={() => saveEdit(b.id)}
                            >
                              Save Changes
                            </Button>
                          </div>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                }

                return (
                  <TableRow key={b.id} className="hover:bg-cream/20">
                    <TableCell className="text-center">
                      <div className="flex flex-col items-center gap-1">
                        <button
                          type="button"
                          onClick={() => moveOrder(idx, "up")}
                          disabled={idx === 0}
                          className="text-black/30 hover:text-black disabled:opacity-20"
                          title="Move Up"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveOrder(idx, "down")}
                          disabled={idx === brands.length - 1}
                          className="text-black/30 hover:text-black disabled:opacity-20"
                          title="Move Down"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </TableCell>

                    <TableCell>
                      {b.logoUrl ? (
                        <div className="relative h-10 w-10 overflow-hidden rounded-lg border border-cream-dark bg-white">
                          <Image
                            src={b.logoUrl}
                            alt={b.name}
                            fill
                            className="object-contain p-1"
                          />
                        </div>
                      ) : (
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-cream-dark bg-cream/40 text-black/40">
                          <Building2 className="h-5 w-5" />
                        </div>
                      )}
                    </TableCell>

                    <TableCell>
                      <div>
                        <div className="font-medium text-black flex items-center gap-2">
                          {b.name}
                          {b.isOwn && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-gold/20 text-brown uppercase">
                              <ShieldCheck className="h-3 w-3" /> Own Line
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-black/50 font-mono mt-0.5">/{b.slug}</p>
                      </div>
                    </TableCell>

                    <TableCell>
                      <span className="text-xs text-black/70">
                        {b.isOwn ? "Manufactured by POTION" : "Original Partner Brand"}
                      </span>
                    </TableCell>

                    <TableCell>
                      <span className="text-xs font-semibold text-black/80">
                        {productCount} product{productCount !== 1 ? "s" : ""}
                      </span>
                    </TableCell>

                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={b.isActive}
                          onCheckedChange={() => toggleActive(b)}
                          aria-label={`Toggle active state for ${b.name}`}
                        />
                        <span className="text-xs text-black/60">
                          {b.isActive ? "Active" : "Inactive"}
                        </span>
                      </div>
                    </TableCell>

                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => startEdit(b)}
                          className="h-8 w-8 p-0 text-black/60 hover:text-black"
                          title="Edit Brand"
                        >
                          <Edit2 className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => deleteBrand(b)}
                          className="h-8 w-8 p-0 text-red-500 hover:text-red-700 hover:bg-red-50"
                          title={
                            productCount > 0
                              ? `Deactivate brand (${productCount} products)`
                              : "Delete brand"
                          }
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
      </div>
    </div>
  );
}

