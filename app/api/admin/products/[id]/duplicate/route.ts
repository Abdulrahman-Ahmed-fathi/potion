import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { revalidateCatalog } from "@/lib/revalidate";
import { logActivity } from "@/lib/activity-log";

export async function POST(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;
  const adminUser = guard.user;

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
    await logActivity({
      actorId: adminUser.id,
      actorEmail: adminUser.email,
      action: "PRODUCT_DUPLICATED",
      entityType: "Product",
      entityId: duplicate.id,
      summary: `Duplicated product ${params.id} -> ${duplicate.name}`,
    });

    return NextResponse.json(duplicate, { status: 201 });
  } catch (error) {
    console.error("Failed to duplicate product:", error);
    return NextResponse.json({ error: "Failed to duplicate product" }, { status: 500 });
  }
}

