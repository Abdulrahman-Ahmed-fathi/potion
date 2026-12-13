import { requireAdminPage } from "@/lib/admin-auth";
import { ProductForm } from "@/components/admin/ProductForm";
import { getAdminTranslator } from "@/lib/admin-i18n";

export default async function NewProductPage() {
  const user = await requireAdminPage();
  const t = getAdminTranslator(user.locale);
  return (
    <div>
      <h2 className="mb-6 text-lg font-medium">{t("admin.crud.addNewProduct")}</h2>
      <ProductForm />
    </div>
  );
}
