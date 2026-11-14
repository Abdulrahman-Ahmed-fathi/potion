"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { SafeImage } from "@/components/store/SafeImage";
import toast from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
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

interface Product {
  id: string;
  name: string;
  slug: string;
  price: number;
  stock: number;
  isFeatured: boolean;
  isBestSeller: boolean;
  isNew: boolean;
  isActive: boolean;
  imageUrl: string;
  category: { name: string } | null;
}

type ToggleField = "isFeatured" | "isBestSeller" | "isNew" | "isActive";

export default function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchProducts = useCallback(() => {
    setLoading(true);
    setError(null);
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    fetchList<Product>(`/api/admin/products?${params}`, "Failed to load products")
      .then(setProducts)
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, [search]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const toggleField = async (id: string, field: ToggleField, value: boolean) => {
    try {
      await fetchJson(`/api/admin/products/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [field]: value }),
      }, "Failed to update product");
      setProducts((prev) =>
        prev.map((p) => (p.id === id ? { ...p, [field]: value } : p))
      );
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const deleteProduct = async (id: string) => {
    if (!confirm("Delete this product?")) return;
    try {
      const data = await fetchJson<{ softDeleted?: boolean }>(
        `/api/admin/products/${id}`,
        { method: "DELETE" },
        "Failed to delete"
      );
      toast.success(data.softDeleted ? "Product deactivated (it has orders)" : "Product deleted");
      fetchProducts();
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <Input
          placeholder="Search products..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full sm:max-w-sm"
        />
        <Button asChild className="w-full sm:w-auto">
          <Link href="/admin/products/new">Add New Product</Link>
        </Button>
      </div>

      <div className="overflow-x-auto rounded-lg border bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Image</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Price</TableHead>
              <TableHead>Stock</TableHead>
              <TableHead>Featured</TableHead>
              <TableHead>Best Seller</TableHead>
              <TableHead>New</TableHead>
              <TableHead>Active</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={10}>Loading...</TableCell></TableRow>
            ) : error ? (
              <TableRow>
                <TableCell colSpan={10} className="text-center">
                  <span className="text-red-600">{error}</span>{" "}
                  <button type="button" onClick={fetchProducts} className="text-brown underline">
                    Retry
                  </button>
                </TableCell>
              </TableRow>
            ) : products.length === 0 ? (
              <TableRow><TableCell colSpan={10} className="text-center text-gray-500">No products</TableCell></TableRow>
            ) : (
              products.map((p) => (
                <TableRow key={p.id}>
                  <TableCell>
                    <div className="relative h-12 w-10 overflow-hidden bg-gray-100">
                      <SafeImage src={p.imageUrl} alt="" fill className="object-cover" sizes="40px" />
                    </div>
                  </TableCell>
                  <TableCell className="font-medium">{p.name}</TableCell>
                  <TableCell>{p.category?.name || "—"}</TableCell>
                  <TableCell>{formatPrice(p.price)}</TableCell>
                  <TableCell>{p.stock}</TableCell>
                  <TableCell>
                    <Switch checked={p.isFeatured} onCheckedChange={(v) => toggleField(p.id, "isFeatured", v)} />
                  </TableCell>
                  <TableCell>
                    <Switch checked={p.isBestSeller} onCheckedChange={(v) => toggleField(p.id, "isBestSeller", v)} />
                  </TableCell>
                  <TableCell>
                    <Switch checked={p.isNew} onCheckedChange={(v) => toggleField(p.id, "isNew", v)} />
                  </TableCell>
                  <TableCell>
                    <Switch checked={p.isActive} onCheckedChange={(v) => toggleField(p.id, "isActive", v)} />
                  </TableCell>
                  <TableCell className="space-x-2 whitespace-nowrap">
                    <Link href={`/admin/products/${p.id}/edit`} className="text-brown hover:underline">Edit</Link>
                    <button onClick={() => deleteProduct(p.id)} className="text-red-600 hover:underline">Delete</button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}