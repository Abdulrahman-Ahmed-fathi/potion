import { requireAdminPage } from "@/lib/admin-auth";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { ProductForm } from "@/components/admin/ProductForm";
import { parseFragranceNotes, parseJsonArray } from "@/lib/utils";

export default async function EditProductPage({
  params,
}: {
  params: { id: string };
}) {
  await requireAdminPage();
  const product = await prisma.product.findUnique({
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
  });

  if (!product) notFound();

  const notes = parseFragranceNotes(product.notes);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-sans font-bold text-black">Edit Product</h2>
        <p className="text-xs text-black/60">Update details, sizes, pricing, images or bundle components.</p>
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
          imageUrl: product.imageUrl,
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
        }}
      />
    </div>
  );
}
