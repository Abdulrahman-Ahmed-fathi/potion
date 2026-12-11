import { requireAdminPage } from "@/lib/admin-auth";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { ProductForm } from "@/components/admin/ProductForm";
import { ProductStockHistoryCard } from "@/components/admin/products/form/ProductStockHistoryCard";
import { parseFragranceNotes, parseJsonArray } from "@/lib/utils";
import { getAdminTranslator } from "@/lib/admin-i18n";

export default async function EditProductPage({
  params,
}: {
  params: { id: string };
}) {
  const user = await requireAdminPage();
  const t = getAdminTranslator(user.locale);
  const [product, stockEventsRaw] = await Promise.all([
    prisma.product.findUnique({
      where: { id: params.id },
      include: {
        variants: { orderBy: { sortOrder: "asc" } },
        bundleItems: {
          orderBy: { sortOrder: "asc" },
          include: {
            variant: {
              include: {
                product: {
                  include: { brand: true },
                },
              },
            },
          },
        },
      },
    }),
    prisma.stockEvent.findMany({
      where: { productId: params.id },
      include: { variant: { select: { size: true } } },
      orderBy: { createdAt: "desc" },
      take: 30,
    }),
  ]);

  if (!product) notFound();

  const notes = parseFragranceNotes(product.notes);
  const stockEvents = stockEventsRaw.map((ev) => ({
    id: ev.id,
    delta: ev.delta,
    reason: ev.reason,
    orderId: ev.orderId,
    actorEmail: ev.actorEmail,
    createdAt: ev.createdAt.toISOString(),
    variantSize: ev.variant?.size ?? null,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-sans font-bold text-black">{t("admin.crud.editProduct")}</h2>
        <p className="text-xs text-black/60">
          Update details, sizes, pricing, images, schedule, or bundle components.
        </p>
      </div>
      <ProductForm
        initialData={{
          id: product.id,
          name: product.name,
          slug: product.slug,
          description: product.description,
          type: product.type,
          brandId: product.brandId || "",
          categoryId: product.categoryId || "",
          comparePrice: product.comparePrice ?? undefined,
          lowStockThreshold: product.lowStockThreshold,
          imageUrl: product.imageUrl,
          imageAlt: product.imageAlt,
          imageAltAr: product.imageAltAr,
          images: parseJsonArray(product.images),
          gender: product.gender as "Unisex" | "Men" | "Women" | undefined,
          concentration: product.concentration || "",
          fragranceFamily: product.fragranceFamily || "",
          topNotes: product.topNotes || "",
          heartNotes: product.heartNotes || "",
          baseNotes: product.baseNotes || "",
          skinType: product.skinType || "",
          keyIngredients: product.keyIngredients || "",
          howToUse: product.howToUse || "",
          notes,
          variants: product.variants.map((v) => ({
            id: v.id,
            initialStock: v.stock,
            size: v.size,
            price: v.price,
            stock: v.stock,
            isDefault: v.isDefault,
          })),
          bundleItems: product.bundleItems,
          isFeatured: product.isFeatured,
          isBestSeller: product.isBestSeller,
          isNew: product.isNew,
          isActive: product.isActive,
          startsAt: product.startsAt ? product.startsAt.toISOString() : null,
          endsAt: product.endsAt ? product.endsAt.toISOString() : null,
        }}
      />

      {product.type !== "BUNDLE" && (
        <ProductStockHistoryCard events={stockEvents} />
      )}
    </div>
  );
}
