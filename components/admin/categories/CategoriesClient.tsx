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

export interface CategoryItem {
  id: string;
  name: string;
  slug: string;
  imageUrl: string;
  _count: { products: number };
}

interface CategoriesClientProps {
  initialCategories: CategoryItem[];
}

export function CategoriesClient({ initialCategories }: CategoriesClientProps) {
  const router = useRouter();
  const [categories, setCategories] = useState<CategoryItem[]>(initialCategories);
  const [name, setName] = useState("");
  const [newImageUrl, setNewImageUrl] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editImageUrl, setEditImageUrl] = useState("");
  const [saving, setSaving] = useState(false);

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
            slug: slugOrFallback(name, "category"),
            imageUrl: newImageUrl,
          }),
        },
        "Failed to create category"
      );
      toast.success("Category created");
      setName("");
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
          body: JSON.stringify({ name: editName.trim(), imageUrl: editImageUrl }),
        },
        "Failed to update category"
      );
      toast.success("Category updated");
      setEditingId(null);
      reload();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const deleteCategory = async (id: string) => {
    if (!confirm("Delete this category?")) return;
    try {
      await fetchJson(`/api/admin/categories/${id}`, { method: "DELETE" }, "Failed to delete");
      toast.success("Category deleted");
      reload();
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={addCategory} className="space-y-4 rounded-2xl border border-line bg-surface p-6 shadow-luxury-sm">
        <h2 className="font-sans text-base font-semibold text-primary">New Category</h2>
        <div>
          <Label htmlFor="catName" className="text-ink text-xs font-medium">Name</Label>
          <Input
            id="catName"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Category name"
            required
            className="mt-1 border-line bg-canvas text-ink"
          />
        </div>
        <ImageUpload label="Category Image" value={newImageUrl} onChange={setNewImageUrl} aspectClass="aspect-[4/3] w-40" />
        <Button type="submit" disabled={saving} className="w-full sm:w-auto bg-primary text-white hover:bg-primary-hover">
          {saving ? "Saving..." : "Add Category"}
        </Button>
      </form>

      <div className="overflow-x-auto rounded-2xl border border-line bg-surface shadow-luxury-sm">
        <Table>
          <TableHeader>
            <TableRow className="border-line hover:bg-transparent">
              <TableHead className="text-ink">Name</TableHead>
              <TableHead className="text-ink">Slug</TableHead>
              <TableHead className="text-ink">Products</TableHead>
              <TableHead className="text-ink">Image</TableHead>
              <TableHead className="text-ink">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {categories.map((cat) => (
              <TableRow key={cat.id} className="border-line hover:bg-canvas/50">
                <TableCell className="text-ink font-medium">
                  {editingId === cat.id ? (
                    <Input value={editName} onChange={(e) => setEditName(e.target.value)} className="border-line bg-canvas text-ink" />
                  ) : (
                    cat.name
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
                    <span className="text-xs text-muted">Uploaded</span>
                  ) : (
                    <span className="text-xs text-muted/60">None</span>
                  )}
                </TableCell>
                <TableCell className="space-x-2">
                  {editingId === cat.id ? (
                    <>
                      <button type="button" disabled={saving} onClick={() => updateCategory(cat.id)} className="text-primary font-medium hover:underline disabled:opacity-50">Save</button>
                      <button type="button" onClick={() => setEditingId(null)} className="text-muted hover:underline ml-2">Cancel</button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(cat.id);
                          setEditName(cat.name);
                          setEditImageUrl(cat.imageUrl || "");
                        }}
                        className="text-primary hover:underline font-medium"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteCategory(cat.id)}
                        className="text-red-600 hover:underline ml-3"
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
    </div>
  );
}
