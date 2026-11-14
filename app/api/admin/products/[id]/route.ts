import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { productPatchSchema } from "@/lib/validations";
import { syncProductStock } from "@/lib/inventory";
import { revalidateCatalog } from "@/lib/revalidate";

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await auth();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    // Partial update: only the fields present in the body are changed.
    const parsed = productPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid data", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const data = parsed.data;
    if (data.slug) {
      const existing = await prisma.product.findFirst({
        where: { slug: data.slug, NOT: { id: params.id } },
      });
      if (existing) {
        return NextResponse.json({ error: "Slug already exists" }, { status: 409 });
      }
    }

    const product = await prisma.$transaction(async (tx) => {
      let defaultPrice: number | undefined;

      if (data.variants !== undefined) {
        const incoming = data.variants;
        const existing = await tx.productVariant.findMany({
          where: { productId: params.id },
        });
        const byId = new Map(existing.map((v) => [v.id, v]));

        // Pass 1: match by id (stable across renames). Pass 2: fall back to size
        // for clients that don't send ids.
        const matches: (typeof existing[number] | undefined)[] = new Array(
          incoming.length
        ).fill(undefined);
        const used = new Set<string>();
        incoming.forEach((v, i) => {
          const m = v.id ? byId.get(v.id) : undefined;
          if (m && !used.has(m.id)) {
            matches[i] = m;
            used.add(m.id);
          }
        });
        incoming.forEach((v, i) => {
          if (matches[i]) return;
          const m = existing.find((e) => e.size === v.size && !used.has(e.id));
          if (m) {
            matches[i] = m;
            used.add(m.id);
          }
        });

        // Variants that were removed in the form.
        const toDelete = existing.filter((e) => !used.has(e.id));
        if (toDelete.length > 0) {
          await tx.productVariant.deleteMany({
            where: { id: { in: toDelete.map((v) => v.id) } },
          });
        }

        // Exactly one default variant, enforced server-side.
        const defaultIndex = Math.max(
          0,
          incoming.findIndex((v) => v.isDefault)
        );
        defaultPrice = incoming[defaultIndex].price;

        for (let i = 0; i < incoming.length; i++) {
          const v = incoming[i];
          const match = matches[i];

          if (!match) {
            await tx.productVariant.create({
              data: {
                productId: params.id,
                size: v.size,
                price: v.price,
                stock: v.stock,
                isDefault: i === defaultIndex,
                sortOrder: i,
              },
            });
            continue;
          }

          // Stock: apply the admin's change as a delta against the stock they
          // were looking at, with an atomic increment. A plain overwrite would
          // erase any order placed while the edit form was open (overselling).
          const hasBaseline = v.initialStock !== undefined;
          const delta = hasBaseline ? v.stock - (v.initialStock as number) : 0;

          const updated = await tx.productVariant.update({
            where: { id: match.id },
            data: {
              size: v.size,
              price: v.price,
              isDefault: i === defaultIndex,
              sortOrder: i,
              ...(hasBaseline
                ? delta !== 0
                  ? { stock: { increment: delta } }
                  : {}
                : { stock: v.stock }), // legacy client without a baseline
            },
          });
          if (updated.stock < 0) {
            await tx.productVariant.update({
              where: { id: match.id },
              data: { stock: 0 },
            });
          }
        }
      }

      await tx.product.update({
        where: { id: params.id },
        data: {
          ...(data.name !== undefined && { name: data.name }),
          ...(data.slug !== undefined && { slug: data.slug }),
          ...(data.description !== undefined && { description: data.description }),
          ...(data.comparePrice !== undefined && { comparePrice: data.comparePrice }),
          ...(data.imageUrl !== undefined && { imageUrl: data.imageUrl }),
          ...(data.images !== undefined && { images: JSON.stringify(data.images) }),
          ...(data.gender !== undefined && { gender: data.gender }),
          ...(data.categoryId !== undefined && { categoryId: data.categoryId || null }),
          ...(data.notes !== undefined && {
            notes: data.notes ? JSON.stringify(data.notes) : null,
          }),
          ...(data.isFeatured !== undefined && { isFeatured: data.isFeatured }),
          ...(data.isBestSeller !== undefined && { isBestSeller: data.isBestSeller }),
          ...(data.isNew !== undefined && { isNew: data.isNew }),
          ...(data.isActive !== undefined && { isActive: data.isActive }),
          ...(defaultPrice !== undefined && { price: defaultPrice }),
        },
      });

      if (data.variants !== undefined) {
        await syncProductStock(tx, params.id);
      }

      return tx.product.findUniqueOrThrow({
        where: { id: params.id },
        include: { variants: { orderBy: { sortOrder: "asc" } } },
      });
    });

    revalidateCatalog();

    return NextResponse.json(product);
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }
    console.error("Product update failed:", error);
    return NextResponse.json({ error: "Failed to update product" }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await auth();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const orderCount = await prisma.orderItem.count({
      where: { productId: params.id },
    });

    if (orderCount > 0) {
      await prisma.product.update({
        where: { id: params.id },
        data: { isActive: false },
      });
      revalidateCatalog();
      return NextResponse.json({ softDeleted: true });
    }

    await prisma.product.delete({ where: { id: params.id } });
    revalidateCatalog();
    return NextResponse.json({ deleted: true });
  } catch {
    return NextResponse.json({ error: "Failed to delete product" }, { status: 500 });
  }
}