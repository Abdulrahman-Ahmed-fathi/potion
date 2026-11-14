import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { revalidateCatalog } from "@/lib/revalidate";

export async function POST(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await auth();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const original = await prisma.product.findUnique({
      where: { id: params.id },
      include: {
        variants: { orderBy: { sortOrder: "asc" } },
        bundleItems: { orderBy: { sortOrder: "asc" } },
      },
    });

    if (!original) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    const uniqueSlug = `${original.slug}-copy-${Date.now().toString(36)}`;

    const duplicate = await prisma.product.create({
      data: {
        name: `${original.name} (Copy)`,
        slug: uniqueSlug,
        description: original.description,
        type: original.type,
        brandId: original.brandId,
        categoryId: original.categoryId,
        price: original.price,
        comparePrice: original.comparePrice,
        stock: original.stock,
        imageUrl: original.imageUrl,
        images: original.images,
        gender: original.gender,
        notes: original.notes,
        concentration: original.concentration,
        fragranceFamily: original.fragranceFamily,
        topNotes: original.topNotes,
        heartNotes: original.heartNotes,
        baseNotes: original.baseNotes,
        skinType: original.skinType,
        keyIngredients: original.keyIngredients,
        howToUse: original.howToUse,
        isFeatured: false,
        isBestSeller: false,
        isNew: true,
        isActive: false, // Inactive by default for safety
        variants: {
          create: original.variants.map((v, i) => ({
            size: v.size,
            price: v.price,
            stock: v.stock,
            isDefault: v.isDefault,
            sortOrder: i,
          })),
        },
        bundleItems: {
          create: original.bundleItems.map((bi, i) => ({
            variantId: bi.variantId,
            quantity: bi.quantity,
            sortOrder: i,
          })),
        },
      },
      include: {
        variants: true,
        bundleItems: true,
      },
    });

    revalidateCatalog();

    return NextResponse.json(duplicate, { status: 201 });
  } catch (error) {
    console.error("Failed to duplicate product:", error);
    return NextResponse.json({ error: "Failed to duplicate product" }, { status: 500 });
  }
}

