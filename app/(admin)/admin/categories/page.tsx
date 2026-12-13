import { requireAdminPage } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { withDbRetry } from "@/lib/db-retry";
import { CategoriesClient } from "@/components/admin/categories/CategoriesClient";

export const dynamic = "force-dynamic";

export default async function AdminCategoriesPage() {
  await requireAdminPage();
  const categories = await withDbRetry(() =>
    prisma.category.findMany({
      include: { _count: { select: { products: true } } },
      orderBy: { name: "asc" },
    })
  );

  const formatted = categories.map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    imageUrl: c.imageUrl || "",
    _count: c._count,
  }));

  return <CategoriesClient initialCategories={formatted} />;
}
