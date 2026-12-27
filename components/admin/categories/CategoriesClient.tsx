"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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

export interface CategoryItem {
  id: string;
  name: string;
  nameAr?: string | null;
  slug: string;
  imageUrl: string;
  _count: { products: number };
}

interface CategoriesClientProps {
  initialCategories: CategoryItem[];
}

export function CategoriesClient({ initialCategories }: CategoriesClientProps) {
  const { t } = useAdminLocale();
  const router = useRouter();
  const [categories, setCategories] = useState<CategoryItem[]>(initialCategories);
  const [name, setName] = useState("");
  const [nameAr, setNameAr] = useState("");
  const [newImageUrl, setNewImageUrl] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editNameAr, setEditNameAr] = useState("");
  const [editImageUrl, setEditImageUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [moveDeleteTarget, setMoveDeleteTarget] = useState<{
    id: string;
    name: string;
    productCount: number;
  } | null>(null);

  const reload = () => {
    fetchList<CategoryItem>("/api/admin/categories", "Failed to load categories")
      .then(setCategories)
      .catch(() => {});
    router.refresh();
  };

  const addCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      await fetchJson(
        "/api/admin/categories",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: name.trim(),
            nameAr: nameAr.trim() || null,
            slug: slugOrFallback(name, "category"),
            imageUrl: newImageUrl,
          }),
        },
        "Failed to create category"
      );
      toast.success(t("admin.toasts.categoryCreated"));
      setName("");
      setNameAr("");
      setNewImageUrl("");
      reload();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const updateCategory = async (id: string) => {
    if (saving) return;
    setSaving(true);
    try {
      await fetchJson(
        `/api/admin/categories/${id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: editName.trim(), nameAr: editNameAr.trim() || null, imageUrl: editImageUrl }),
        },
        "Failed to update category"
      );
      toast.success(t("admin.toasts.categoryUpdated"));
      setEditingId(null);
      reload();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const deleteCategory = async (cat: CategoryItem) => {
    if (!confirm(`Delete "${cat.name}"?`)) return;
    const res = await fetch(`/api/admin/categories/${cat.id}`, { method: "DELETE" });
    const data = await res.json().catch(() => ({}));
    if (res.status === 409 && data.requiresMove) {
      setMoveDeleteTarget({
        id: cat.id,
        name: cat.name,
        productCount: data.productCount ?? cat._count.products,
      });
      return;
    }
    if (!res.ok) {
      toast.error(data.error || t("admin.toasts.categoryDeleteFailed"));
      return;
    }
    toast.success(t("admin.toasts.categoryDeleted"));
    reload();
  };

  const confirmMoveDelete = async (targetId: string) => {
    if (!moveDeleteTarget) return;
    const res = await fetch(
      `/api/admin/categories/${moveDeleteTarget.id}?moveToId=${encodeURIComponent(targetId)}`,
      { method: "DELETE" }
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      toast.error(data.error || t("admin.toasts.categoryMoveDeleteFailed"));
      return;
    }
    toast.success(t("admin.toasts.categoryMovedDeleted", { count: data.movedProducts ?? 0 }));
    setMoveDeleteTarget(null);
    reload();
  };

  return (
    <div className="space-y-6">
      <form onSubmit={addCategory} className="space-y-4 rounded-2xl border border-line bg-surface p-6 shadow-luxury-sm">
        <h2 className="font-sans text-base font-semibold text-primary">{t("admin.crud.newCategory")}</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label htmlFor="catName" className="text-ink text-xs font-medium">{t("admin.crud.nameEnglish")}</Label>
            <Input
              id="catName"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t("admin.ui.placeholders.categoryName")}
              required
              className="mt-1 border-line bg-canvas text-ink"
            />
          </div>
          <div>
            <Label htmlFor="catNameAr" className="text-ink text-xs font-medium">الاسم (العربية)</Label>
            <Input
              id="catNameAr"
              dir="rtl"
              value={nameAr}
              onChange={(e) => setNameAr(e.target.value)}
              placeholder="اسم التصنيف"
              className="mt-1 border-line bg-canvas text-ink"
            />
          </div>
        </div>
        <ImageUpload label={t("admin.ui.labels.categoryImage")} value={newImageUrl} onChange={setNewImageUrl} aspectClass="aspect-[4/3] w-40" />
        <Button type="submit" disabled={saving} className="w-full sm:w-auto bg-primary text-white hover:bg-primary-hover">
          {saving ? "Saving..." : "Add Category"}
        </Button>
      </form>

      <div className="overflow-x-auto rounded-2xl border border-line bg-surface shadow-luxury-sm">
        <Table>
          <TableHeader>
            <TableRow className="border-line hover:bg-transparent">
              <TableHead className="text-ink">{t("admin.crud.name")}</TableHead>
              <TableHead className="text-ink">{t("admin.crud.slug")}</TableHead>
              <TableHead className="text-ink">{t("admin.crud.products")}</TableHead>
              <TableHead className="text-ink">{t("admin.crud.image")}</TableHead>
              <TableHead className="text-ink">{t("admin.crud.actions")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {categories.map((cat) => (
              <TableRow key={cat.id} className="border-line hover:bg-canvas/50">
                <TableCell className="text-ink font-medium">
                  {editingId === cat.id ? (
                    <div className="space-y-1.5">
                      <Input value={editName} onChange={(e) => setEditName(e.target.value)} className="border-line bg-canvas text-ink" placeholder={t("admin.ui.placeholders.englishLabel")} />
                      <Input dir="rtl" value={editNameAr} onChange={(e) => setEditNameAr(e.target.value)} className="border-line bg-canvas text-ink" placeholder="العربية" />
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      <span>{cat.name}</span>
                      {!cat.nameAr?.trim() && (
                        <span className="inline-flex items-center rounded bg-slate-100 px-1.5 py-0.5 font-medium text-slate-700 text-caption">
                          Missing AR
                        </span>
                      )}
                      {cat.nameAr && <span className="w-full text-xs text-muted" dir="rtl">{cat.nameAr}</span>}
                    </div>
                  )}
                </TableCell>
                <TableCell className="text-muted">{cat.slug}</TableCell>
                <TableCell className="text-ink">{cat._count.products}</TableCell>
                <TableCell>
                  {editingId === cat.id ? (
                    <ImageUpload
                      label=""
                      value={editImageUrl}
                      onChange={setEditImageUrl}
                      aspectClass="aspect-[4/3] w-24"
                    />
                  ) : cat.imageUrl ? (
                    <span className="text-xs text-muted">{t("admin.crud.uploaded")}</span>
                  ) : (
                    <span className="text-xs text-muted/60">{t("admin.crud.none")}</span>
                  )}
                </TableCell>
                <TableCell className="space-x-2 rtl:space-x-reverse">
                  {editingId === cat.id ? (
                    <>
                      <button type="button" disabled={saving} onClick={() => updateCategory(cat.id)} className="text-primary font-medium hover:underline disabled:opacity-50">{t("admin.crud.save")}</button>
                      <button type="button" onClick={() => setEditingId(null)} className="text-muted hover:underline ms-2">{t("admin.crud.cancel")}</button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(cat.id);
                          setEditName(cat.name);
                          setEditNameAr(cat.nameAr || "");
                          setEditImageUrl(cat.imageUrl || "");
                        }}
                        className="text-primary hover:underline font-medium"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteCategory(cat)}
                        className="text-red-600 hover:underline ms-3"
                      >
                        Delete
                      </button>
                    </>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <MoveAndDeleteDialog
        open={Boolean(moveDeleteTarget)}
        entityLabel={t("admin.ui.categoryEntity")}
        sourceName={moveDeleteTarget?.name || ""}
        productCount={moveDeleteTarget?.productCount || 0}
        targets={categories
          .filter((c) => c.id !== moveDeleteTarget?.id)
          .map((c) => ({ id: c.id, name: c.name }))}
        onClose={() => setMoveDeleteTarget(null)}
        onConfirmMoveDelete={confirmMoveDelete}
      />
    </div>
  );
}
