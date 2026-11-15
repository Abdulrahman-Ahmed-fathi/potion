"use client";

import { useEffect, useState } from "react";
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

interface Category {
  id: string;
  name: string;
  slug: string;
  imageUrl: string;
  _count: { products: number };
}

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [name, setName] = useState("");
  const [newImageUrl, setNewImageUrl] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editImageUrl, setEditImageUrl] = useState("");

  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const fetchCategories = () => {
    setLoadError(null);
    fetchList<Category>("/api/admin/categories", "Failed to load categories")
      .then(setCategories)
      .catch((e: Error) => setLoadError(e.message));
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const addCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      await fetchJson("/api/admin/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          slug: slugOrFallback(name, "category"),
          imageUrl: newImageUrl,
        }),
      }, "Failed to create category");
      toast.success("Category created");
      setName("");
      setNewImageUrl("");
      fetchCategories();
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
      // The slug is deliberately NOT sent: renaming a category must not change
      // its URL (shared /products?category=… links keep working).
      await fetchJson(`/api/admin/categories/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: editName.trim(), imageUrl: editImageUrl }),
      }, "Failed to update category");
      toast.success("Category updated");
      setEditingId(null);
      fetchCategories();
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
      fetchCategories();
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={addCategory} className="space-y-4 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
        <h2 className="font-medium">New Category</h2>
        <div>
          <Label htmlFor="catName">Name</Label>
          <Input
            id="catName"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Category name"
            required
            className="mt-1"
          />
        </div>
        <ImageUpload label="Category Image" value={newImageUrl} onChange={setNewImageUrl} aspectClass="aspect-[4/3] w-40" />
        <Button type="submit" disabled={saving} className="w-full sm:w-auto">
          {saving ? "Saving..." : "Add Category"}
        </Button>
      </form>

      {loadError && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {loadError}{" "}
          <button type="button" onClick={fetchCategories} className="underline">
            Retry
          </button>
        </div>
      )}

      <div className="overflow-x-auto rounded-2xl border border-stone-200 bg-white shadow-sm">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Slug</TableHead>
              <TableHead>Products</TableHead>
              <TableHead>Image</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {categories.map((cat) => (
              <TableRow key={cat.id}>
                <TableCell>
                  {editingId === cat.id ? (
                    <Input value={editName} onChange={(e) => setEditName(e.target.value)} />
                  ) : (
                    cat.name
                  )}
                </TableCell>
                <TableCell>{cat.slug}</TableCell>
                <TableCell>{cat._count.products}</TableCell>
                <TableCell>
                  {editingId === cat.id ? (
                    <ImageUpload
                      label=""
                      value={editImageUrl}
                      onChange={setEditImageUrl}
                      aspectClass="aspect-[4/3] w-24"
                    />
                  ) : cat.imageUrl ? (
                    <span className="text-xs text-stone-500">Uploaded</span>
                  ) : (
                    <span className="text-xs text-stone-400">None</span>
                  )}
                </TableCell>
                <TableCell className="space-x-2">
                  {editingId === cat.id ? (
                    <>
                      <button type="button" disabled={saving} onClick={() => updateCategory(cat.id)} className="text-primary disabled:opacity-50">Save</button>
                      <button type="button" onClick={() => setEditingId(null)}>Cancel</button>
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
                        className="text-primary hover:underline"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteCategory(cat.id)}
                        className="text-red-600 hover:underline"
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
