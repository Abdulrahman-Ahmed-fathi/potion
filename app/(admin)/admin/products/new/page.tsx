import { requireAdminPage } from "@/lib/admin-auth";
import { ProductForm } from "@/components/admin/ProductForm";

export default async function NewProductPage() {
  await requireAdminPage();
  return (
    <div>
      <h2 className="mb-6 text-lg font-medium">Add New Product</h2>
      <ProductForm />
    </div>
  );
}
