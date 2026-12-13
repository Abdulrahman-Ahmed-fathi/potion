import Link from "next/link";
import { Plus } from "lucide-react";
import { Prisma } from "@prisma/client";
import { requireAdminPage } from "@/lib/admin-auth";
import { isAppLocale } from "@/i18n/routing";
import { getAdminTranslator } from "@/lib/admin-i18n";
import { prisma } from "@/lib/prisma";
import { withDbRetry } from "@/lib/db-retry";
import { enrichProductsWithBundles } from "@/lib/products";
import { PageHeader } from "@/components/admin/PageHeader";
import { Button } from "@/components/ui/button";
import { ProductsTableClient } from "@/components/admin/products/ProductsTableClient";
import { ProductsCsvControls } from "@/components/admin/products/ProductsCsvDialog";
import type { AdminProductRow } from "@/components/admin/products/types";
import type { ProductType } from "@/lib/validations";

export const dynamic = "force-dynamic";

interface AdminProductsPageProps {
  searchParams: {
    search?: string;
    type?: string;
    brandId?: string;
    categoryId?: string;
    status?: string;
    page?: string;
  };
}

export default async function AdminProductsPage({ searchParams }: AdminProductsPageProps) {
  const adminUser = await requireAdminPage();
  const isOwner = adminUser.role === "OWNER";
  const t = getAdminTranslator(isAppLocale(adminUser.locale) ? adminUser.locale : "en");

  const page = Math.max(1, Number(searchParams.page) || 1);
  const limit = 20;
  const search = searchParams.search?.trim() || "";
  const type = searchParams.type?.trim() || "";
  const brandId = searchParams.brandId?.trim() || "";
  const categoryId = searchParams.categoryId?.trim() || "";
  const status = searchParams.status?.trim() || "";

  const where: Prisma.ProductWhereInput = {};
  if (search) {
    where.OR = [
      { name: { contains: search, mode: "insensitive" } },
      { slug: { contains: search, mode: "insensitive" } },
      { brand: { name: { contains: search, mode: "insensitive" } } },
    ];
  }
  if (type) where.type = type as ProductType;
  if (brandId) where.brandId = brandId;
  if (categoryId) where.categoryId = categoryId;
  if (status === "active") where.isActive = true;
  else if (status === "draft") where.isActive = false;

  const [rawProducts, total, brands, categories] = await withDbRetry(() =>
    Promise.all([
      prisma.product.findMany({
        where,
        include: {
          brand: { select: { id: true, name: true, isOwn: true } },
          category: { select: { id: true, name: true } },
          variants: { orderBy: { sortOrder: "asc" } },
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.product.count({ where }),
      prisma.brand.findMany({
        select: { id: true, name: true, isOwn: true },
        orderBy: { name: "asc" },
      }),
      prisma.category.findMany({
        select: { id: true, name: true },
        orderBy: { name: "asc" },
      }),
    ])
  );

  const enriched = await enrichProductsWithBundles(rawProducts as never);
  const products: AdminProductRow[] = enriched.map((p) => ({
    id: p.id,
    name: p.name,
    nameAr: p.nameAr,
    description: p.description,
    descriptionAr: p.descriptionAr,
    slug: p.slug,
    type: p.type,
    price: p.price,
    comparePrice: p.comparePrice,
    stock: p.stock,
    lowStockThreshold: p.lowStockThreshold,
    imageUrl: p.imageUrl,
    isActive: p.isActive,
    isFeatured: p.isFeatured,
    isBestSeller: p.isBestSeller,
    isNew: p.isNew,
    startsAt: p.startsAt ? p.startsAt.toISOString() : null,
    endsAt: p.endsAt ? p.endsAt.toISOString() : null,
    brand: p.brand,
    category: p.category,
    variants: p.variants.map((v) => ({
      id: v.id,
      size: v.size,
      price: v.price,
      stock: v.stock,
      isDefault: v.isDefault,
    })),
    bundlePricing: p.bundlePricing,
    bundleStock: p.bundleStock,
    outOfStockComponents: p.outOfStockComponents,
  }));

  const totalPages = Math.ceil(total / limit) || 1;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <PageHeader
          title={t("admin.nav.products")}
          description={t("admin.crud.productsHelp")}
        />
        <div className="flex flex-wrap items-center gap-2">
          <ProductsCsvControls isOwner={isOwner} />
          <Button asChild size="sm" className="gap-1.5">
            <Link href="/admin/products/new">
              <Plus className="h-4 w-4" />
              {t("admin.crud.addNewProduct")}
            </Link>
          </Button>
        </div>
      </div>

      <ProductsTableClient
        products={products}
        brands={brands}
        categories={categories}
        total={total}
        page={page}
        totalPages={totalPages}
        isOwner={isOwner}
      />
    </div>
  );
}
