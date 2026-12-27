"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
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
import { MoveAndDeleteDialog } from "@/components/admin/MoveAndDeleteDialog";
import { useAdminLocale } from "@/components/admin/AdminLocaleProvider";

export interface BrandItem {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  coverImageUrl?: string | null;
  description: string | null;
  nameAr?: string | null;
  descriptionAr?: string | null;
  isOwn: boolean;
  isActive: boolean;
  sortOrder: number;
  _count?: { products: number };
}

interface BrandsClientProps {
  initialBrands: BrandItem[];
}

export function BrandsClient({ initialBrands }: BrandsClientProps) {
  const { t } = useAdminLocale();
  const router = useRouter();
  const [brands, setBrands] = useState<BrandItem[]>(initialBrands);
  const [saving, setSaving] = useState(false);

  // New Brand Form State
  const [showAddForm, setShowAddForm] = useState(false);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [coverImageUrl, setCoverImageUrl] = useState("");
  const [description, setDescription] = useState("");
  const [nameAr, setNameAr] = useState("");
  const [descriptionAr, setDescriptionAr] = useState("");
  const [isOwn, setIsOwn] = useState(false);
  const [isActive, setIsActive] = useState(true);

  // Edit State
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editSlug, setEditSlug] = useState("");
  const [editLogoUrl, setEditLogoUrl] = useState("");
  const [editCoverImageUrl, setEditCoverImageUrl] = useState("");
  const [moveDeleteTarget, setMoveDeleteTarget] = useState<{ id: string; name: string; productCount: number } | null>(null);
  const [editDescription, setEditDescription] = useState("");
  const [editNameAr, setEditNameAr] = useState("");
  const [editDescriptionAr, setEditDescriptionAr] = useState("");
  const [editIsOwn, setEditIsOwn] = useState(false);
  const [editIsActive, setEditIsActive] = useState(true);

  const reload = () => {
    fetchList<BrandItem>("/api/admin/brands", "Failed to load brands")
      .then(setBrands)
      .catch(() => {});
    router.refresh();
  };

  const handleNameChange = (val: string) => {
    setName(val);
    setSlug(slugOrFallback(val, "brand"));
  };

  const addBrand = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error(t("admin.toasts.brandNameRequired"));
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
            nameAr: nameAr.trim() || null,
            slug: slug.trim() || slugOrFallback(name, "brand"),
            logoUrl: logoUrl.trim() || null,
            coverImageUrl: coverImageUrl.trim() || null,
            description: description.trim() || null,
            descriptionAr: descriptionAr.trim() || null,
            isOwn,
            isActive,
            sortOrder: brands.length,
          }),
        },
        "Failed to create brand"
      );
      toast.success(t("admin.toasts.brandCreated"));
      setName("");
      setSlug("");
      setLogoUrl("");
      setCoverImageUrl("");
      setDescription("");
      setNameAr("");
      setDescriptionAr("");
      setIsOwn(false);
      setIsActive(true);
      setShowAddForm(false);
      reload();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (brand: BrandItem) => {
    setEditingId(brand.id);
    setEditName(brand.name);
    setEditSlug(brand.slug);
    setEditLogoUrl(brand.logoUrl || "");
    setEditCoverImageUrl(brand.coverImageUrl || "");
    setEditDescription(brand.description || "");
    setEditNameAr(brand.nameAr || "");
    setEditDescriptionAr(brand.descriptionAr || "");
    setEditIsOwn(brand.isOwn);
    setEditIsActive(brand.isActive);
  };

  const saveEdit = async (id: string) => {
    if (!editName.trim()) {
      toast.error(t("admin.toasts.brandNameRequired"));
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
            nameAr: editNameAr.trim() || null,
            slug: editSlug.trim() || slugOrFallback(editName, "brand"),
            logoUrl: editLogoUrl.trim() || null,
            coverImageUrl: editCoverImageUrl.trim() || null,
            description: editDescription.trim() || null,
            descriptionAr: editDescriptionAr.trim() || null,
            isOwn: editIsOwn,
            isActive: editIsActive,
          }),
        },
        "Failed to update brand"
      );
      toast.success(t("admin.toasts.brandUpdated"));
      setEditingId(null);
      reload();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (brand: BrandItem) => {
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
      toast.success(brand.isActive ? t("admin.toasts.brandDeactivated") : t("admin.toasts.brandActivated"));
      router.refresh();
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const deleteBrand = async (brand: BrandItem) => {
    const productCount = brand._count?.products || 0;
    if (!confirm(`Delete brand "${brand.name}"?`)) {
      return;
    }

    const res = await fetch(`/api/admin/brands/${brand.id}`, { method: "DELETE" });
    const data = await res.json().catch(() => ({}));
    if (res.status === 409 && data.requiresMove) {
      setMoveDeleteTarget({
        id: brand.id,
        name: brand.name,
        productCount: data.productCount ?? productCount,
      });
      return;
    }
    if (!res.ok) {
      toast.error(data.error || t("admin.toasts.brandDeleteFailed"));
      return;
    }
    toast.success(t("admin.toasts.brandDeleted"));
    reload();
  };

  const confirmMoveDelete = async (targetId: string) => {
    if (!moveDeleteTarget) return;
    const res = await fetch(
      `/api/admin/brands/${moveDeleteTarget.id}?moveToId=${encodeURIComponent(targetId)}`,
      { method: "DELETE" }
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      toast.error(data.error || t("admin.toasts.brandMoveDeleteFailed"));
      return;
    }
    toast.success(t("admin.toasts.brandMovedDeleted", { count: data.movedProducts ?? 0 }));
    setMoveDeleteTarget(null);
    reload();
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
      router.refresh();
    } catch (err) {
      toast.error((err as Error).message);
      reload();
    }
  };

  return (
    <div className="space-y-6 pb-20">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink font-sans flex items-center gap-2 text-heading-tight">
            <Sparkles className="h-6 w-6 text-primary" />
            Brands
          </h1>
          <p className="text-sm text-muted mt-1">
            Manage POTION house brand and original partner brands (Musal Assaf, Abraq, etc.).
          </p>
        </div>
        <Button
          onClick={() => setShowAddForm(!showAddForm)}
          className="bg-primary text-white hover:bg-primary-hover transition-colors gap-2 self-start sm:self-auto rounded-xl"
        >
          {showAddForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          {showAddForm ? "Cancel" : "Add Brand"}
        </Button>
      </div>

      {/* Add Brand Accordion / Panel */}
      {showAddForm && (
        <form
          onSubmit={addBrand}
          className="rounded-2xl border border-line bg-surface p-6 shadow-luxury-sm space-y-5"
        >
          <h2 className="text-lg font-semibold text-ink font-sans">{t("admin.crud.newBrand")}</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-2">
              <Label htmlFor="brand-name" className="text-ink text-xs font-medium">{t("admin.crud.brandNameEnglish")}</Label>
              <Input
                id="brand-name"
                placeholder={t("admin.ui.placeholders.brandName")}
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
                required
                className="border-line bg-canvas text-ink"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="brand-slug" className="text-ink text-xs font-medium">{t("admin.crud.urlSlug")}</Label>
              <Input
                id="brand-slug"
                placeholder={t("admin.ui.placeholders.brandSlug")}
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                required
                className="border-line bg-canvas text-ink"
              />
            </div>

            <div className="space-y-2 md:col-span-2">
              <ImageUpload
                label={t("admin.ui.labels.brandLogo")}
                value={logoUrl}
                onChange={setLogoUrl}
                aspectClass="h-20 w-20"
              />
            </div>
            <div className="space-y-2 md:col-span-2">
              <ImageUpload
                label={t("admin.ui.labels.brandCover")}
                value={coverImageUrl}
                onChange={setCoverImageUrl}
                aspectClass="h-24 w-48"
              />
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="brand-desc" className="text-ink text-xs font-medium">{t("admin.crud.descriptionEnglish")}</Label>
              <Input
                id="brand-desc"
                placeholder={t("admin.ui.placeholders.brandDescription")}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="border-line bg-canvas text-ink"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="brand-name-ar" className="text-ink text-xs font-medium">اسم العلامة (العربية)</Label>
              <Input
                id="brand-name-ar"
                dir="rtl"
                placeholder="مثال: عساف، أبرق"
                value={nameAr}
                onChange={(e) => setNameAr(e.target.value)}
                className="border-line bg-canvas text-ink"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="brand-desc-ar" className="text-ink text-xs font-medium">الوصف (العربية)</Label>
              <Input
                id="brand-desc-ar"
                dir="rtl"
                placeholder="نبذة مختصرة عن العلامة"
                value={descriptionAr}
                onChange={(e) => setDescriptionAr(e.target.value)}
                className="border-line bg-canvas text-ink"
              />
            </div>

            <div className="flex items-center justify-between rounded-xl border border-line p-4 bg-canvas/30">
              <div>
                <p className="text-sm font-medium text-ink">{t("admin.crud.ownLine")}</p>
                <p className="text-xs text-muted">
                  Enable if this is POTION manufactured house collection
                </p>
              </div>
              <Switch checked={isOwn} onCheckedChange={setIsOwn} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="brand-name-ar" className="text-ink text-xs font-medium">اسم العلامة (العربية)</Label>
              <Input
                id="brand-name-ar"
                dir="rtl"
                placeholder="مثال: عساف، أبرق"
                value={nameAr}
                onChange={(e) => setNameAr(e.target.value)}
                className="border-line bg-canvas text-ink"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="brand-desc-ar" className="text-ink text-xs font-medium">الوصف (العربية)</Label>
              <Input
                id="brand-desc-ar"
                dir="rtl"
                placeholder="نبذة مختصرة عن العلامة"
                value={descriptionAr}
                onChange={(e) => setDescriptionAr(e.target.value)}
                className="border-line bg-canvas text-ink"
              />
            </div>

            <div className="flex items-center justify-between rounded-xl border border-line p-4 bg-canvas/30">
              <div>
                <p className="text-sm font-medium text-ink">{t("admin.crud.activeStatus")}</p>
                <p className="text-xs text-muted">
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
              className="border-line"
              onClick={() => setShowAddForm(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saving} className="bg-primary text-white hover:bg-primary-hover">
              {saving ? "Creating…" : "Create Brand"}
            </Button>
          </div>
        </form>
      )}

      {/* Brands List Table */}
      <div className="rounded-2xl border border-line bg-surface shadow-luxury-sm overflow-hidden">
        {brands.length === 0 ? (
          <div className="p-8 text-center text-sm text-muted">
            No brands found. Click &quot;Add Brand&quot; above to create one.
          </div>
        ) : (
          <Table>
            <TableHeader className="bg-canvas/40">
              <TableRow className="border-line">
                <TableHead className="w-12 text-center text-ink">{t("admin.crud.order")}</TableHead>
                <TableHead className="w-16 text-ink">{t("admin.crud.logo")}</TableHead>
                <TableHead className="text-ink">{t("admin.crud.brandName")}</TableHead>
                <TableHead className="text-ink">{t("admin.crud.type")}</TableHead>
                <TableHead className="text-ink">{t("admin.crud.products")}</TableHead>
                <TableHead className="text-ink">{t("admin.crud.status")}</TableHead>
                <TableHead className="text-end text-ink">{t("admin.crud.actions")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {brands.map((b, idx) => {
                const isEditing = editingId === b.id;
                const productCount = b._count?.products || 0;

                if (isEditing) {
                  return (
                    <TableRow key={b.id} className="bg-primary/5 border-line">
                      <TableCell colSpan={7} className="p-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="space-y-1">
                            <Label className="text-xs text-ink">{t("admin.crud.brandFieldName")}</Label>
                            <Input
                              value={editName}
                              onChange={(e) => setEditName(e.target.value)}
                              className="h-9 border-line bg-canvas text-ink"
                            />
                          </div>
                          <div className="space-y-1">
                            <Label className="text-xs text-ink">{t("admin.crud.brandFieldSlug")}</Label>
                            <Input
                              value={editSlug}
                              onChange={(e) => setEditSlug(e.target.value)}
                              className="h-9 border-line bg-canvas text-ink"
                            />
                          </div>
                          <div className="md:col-span-2 space-y-1">
                            <ImageUpload
                              label={t("admin.ui.labels.brandLogo")}
                              value={editLogoUrl}
                              onChange={setEditLogoUrl}
                              aspectClass="h-20 w-20"
                            />
                          </div>
                          <div className="md:col-span-2 space-y-1">
                            <Label className="text-xs text-ink">Description (English)</Label>
                            <Input
                              value={editDescription}
                              onChange={(e) => setEditDescription(e.target.value)}
                              className="h-9 border-line bg-canvas text-ink"
                            />
                          </div>
                          <div className="space-y-1">
                            <Label className="text-xs text-ink">اسم العلامة (العربية)</Label>
                            <Input
                              dir="rtl"
                              value={editNameAr}
                              onChange={(e) => setEditNameAr(e.target.value)}
                              className="h-9 border-line bg-canvas text-ink"
                            />
                          </div>
                          <div className="space-y-1">
                            <Label className="text-xs text-ink">الوصف (العربية)</Label>
                            <Input
                              dir="rtl"
                              value={editDescriptionAr}
                              onChange={(e) => setEditDescriptionAr(e.target.value)}
                              className="h-9 border-line bg-canvas text-ink"
                            />
                          </div>
                          <div className="flex items-center gap-3">
                            <Switch
                              id={`edit-own-${b.id}`}
                              checked={editIsOwn}
                              onCheckedChange={setEditIsOwn}
                            />
                            <Label htmlFor={`edit-own-${b.id}`} className="text-xs text-ink cursor-pointer">
                              POTION Own Line
                            </Label>
                          </div>
                          <div className="space-y-1">
                            <Label className="text-xs text-ink">اسم العلامة (العربية)</Label>
                            <Input
                              dir="rtl"
                              value={editNameAr}
                              onChange={(e) => setEditNameAr(e.target.value)}
                              className="h-9 border-line bg-canvas text-ink"
                            />
                          </div>
                          <div className="space-y-1">
                            <Label className="text-xs text-ink">الوصف (العربية)</Label>
                            <Input
                              dir="rtl"
                              value={editDescriptionAr}
                              onChange={(e) => setEditDescriptionAr(e.target.value)}
                              className="h-9 border-line bg-canvas text-ink"
                            />
                          </div>
                          <div className="flex items-center gap-3">
                            <Switch
                              id={`edit-active-${b.id}`}
                              checked={editIsActive}
                              onCheckedChange={setEditIsActive}
                            />
                            <Label htmlFor={`edit-active-${b.id}`} className="text-xs text-ink cursor-pointer">
                              Active
                            </Label>
                          </div>
                          <div className="md:col-span-2 flex justify-end gap-2 pt-2">
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              className="border-line"
                              onClick={() => setEditingId(null)}
                            >
                              Cancel
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              disabled={saving}
                              className="bg-primary text-white hover:bg-primary-hover"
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
                  <TableRow key={b.id} className="hover:bg-canvas/20 border-line">
                    <TableCell className="text-center">
                      <div className="flex flex-col items-center gap-1">
                        <button
                          type="button"
                          onClick={() => moveOrder(idx, "up")}
                          disabled={idx === 0}
                          className="text-muted hover:text-ink disabled:opacity-20"
                          title={t("admin.ui.moveUpTitle")}
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveOrder(idx, "down")}
                          disabled={idx === brands.length - 1}
                          className="text-muted hover:text-ink disabled:opacity-20"
                          title={t("admin.ui.moveDownTitle")}
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </TableCell>

                    <TableCell>
                      {b.logoUrl ? (
                        <div className="relative h-10 w-10 overflow-hidden rounded-lg border border-line bg-surface">
                          <Image
                            src={b.logoUrl}
                            alt={b.name}
                            fill
                            className="object-contain p-1"
                          />
                        </div>
                      ) : (
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-canvas/40 text-muted">
                          <Building2 className="h-5 w-5" />
                        </div>
                      )}
                    </TableCell>

                    <TableCell>
                      <div>
                        <div className="font-medium text-ink flex items-center gap-2 flex-wrap">
                          {b.name}
                          {b.isOwn && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-bold bg-primary/15 text-primary text-badge">
                              <ShieldCheck className="h-3 w-3" /> Own Line
                            </span>
                          )}
                          {(!b.nameAr?.trim() || !b.descriptionAr?.trim()) && (
                            <span className="inline-flex items-center rounded bg-slate-100 px-1.5 py-0.5 font-medium text-slate-700 text-caption">
                              Missing AR
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-muted font-mono mt-0.5">/{b.slug}</p>
                      </div>
                    </TableCell>

                    <TableCell>
                      <span className="text-xs text-ink/70">
                        {b.isOwn ? "Manufactured by POTION" : "Original Partner Brand"}
                      </span>
                    </TableCell>

                    <TableCell>
                      <span className="text-xs font-semibold text-ink">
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
                        <span className="text-xs text-muted">
                          {b.isActive ? "Active" : "Inactive"}
                        </span>
                      </div>
                    </TableCell>

                    <TableCell className="text-end">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => startEdit(b)}
                          className="h-8 w-8 p-0 text-muted hover:text-ink"
                          title={t("admin.ui.editBrandTitle")}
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

      {/* Storefront Dropdown Preview */}
      <div className="rounded-2xl border border-line bg-surface p-5 shadow-luxury-sm space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-ink">{t("admin.crud.storefrontPreview")}</h2>
          <span className="text-xs text-muted">{t("admin.crud.activeBrandsOrder")}</span>
        </div>
        <div className="max-w-xs rounded-xl border border-line bg-white p-2 shadow-sm space-y-1">
          {brands.filter((b) => b.isActive).length === 0 ? (
            <p className="px-3 py-2 text-xs text-muted">{t("admin.crud.noActiveBrands")}</p>
          ) : (
            brands
              .filter((b) => b.isActive)
              .map((b) => (
                <div
                  key={b.id}
                  className="flex items-center justify-between rounded-lg px-3 py-1.5 text-xs text-ink hover:bg-blush/20"
                >
                  <span className="font-medium">{b.name}</span>
                  <span className="text-muted text-caption">
                    {b.isOwn ? "POTION" : "Partner"}
                  </span>
                </div>
              ))
          )}
        </div>
      </div>

      <MoveAndDeleteDialog
        open={Boolean(moveDeleteTarget)}
        entityLabel={t("admin.ui.brandEntity")}
        sourceName={moveDeleteTarget?.name || ""}
        productCount={moveDeleteTarget?.productCount || 0}
        targets={brands
          .filter((b) => b.id !== moveDeleteTarget?.id)
          .map((b) => ({ id: b.id, name: b.name }))}
        onClose={() => setMoveDeleteTarget(null)}
        onConfirmMoveDelete={confirmMoveDelete}
      />
    </div>
  );
}
