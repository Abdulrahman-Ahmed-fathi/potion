import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { requireAdmin, requireRole } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { productPatchSchema } from "@/lib/validations";
import { syncProductStock, recordStockEvent } from "@/lib/inventory";
import { suggestAvailableSlug } from "@/lib/products-helpers";
import { revalidateCatalog } from "@/lib/revalidate";
import { logActivity } from "@/lib/activity-log";
import {
  calculateBundleStock,
  validateBundleRules,
  type BundleComponentInput,
} from "@/lib/bundle";
import { enrichProductWithBundleData, productInclude } from "@/lib/products";

export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  try {
    const product = await prisma.product.findUnique({
      where: { id: params.id },
      include: {
        ...productInclude,
        _count: { select: { orderItems: true } },
      },
    });

    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    return NextResponse.json(enrichProductWithBundleData(product));
  } catch (error) {
    console.error("Failed to fetch product:", error);
    return NextResponse.json({ error: "Failed to fetch product" }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;
  const adminUser = guard.user;

  try {
    const body = await request.json();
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
        const suggestedSlug = await suggestAvailableSlug(prisma, data.slug, params.id);
        return NextResponse.json({ error: "This slug is already in use.", suggestedSlug }, { status: 409 });
      }
    }

    const existingProduct = await prisma.product.findUnique({
      where: { id: params.id },
      include: { variants: true, bundleItems: true },
    });
    if (!existingProduct) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    const productType = data.type || existingProduct.type;

    const product = await prisma.$transaction(async (tx) => {
      let defaultPrice: number | undefined;
      let bundleDerivedStock: number | undefined;

      // Handle bundle validation and items if type is BUNDLE and bundleItems are sent
      if (productType === "BUNDLE" && data.bundleItems !== undefined) {
        if (data.bundleItems.length < 2) {
          throw new Error("A bundle requires at least 2 distinct component products.");
        }

        const variantIds = data.bundleItems.map((bi) => bi.variantId);
        const componentVariants = await tx.productVariant.findMany({
          where: { id: { in: variantIds } },
          include: {
            product: {
              include: { brand: true },
            },
          },
        });

        if (componentVariants.length !== variantIds.length) {
          throw new Error("One or more selected bundle components could not be found.");
        }

        const componentsForValidation: BundleComponentInput[] = data.bundleItems.map((bi) => {
          const cv = componentVariants.find((v) => v.id === bi.variantId)!;
          return {
            variantId: bi.variantId,
            price: cv.price,
            stock: cv.stock,
            quantity: bi.quantity,
            name: cv.product.name,
            size: cv.size,
            product: {
              id: cv.product.id,
              name: cv.product.name,
              type: cv.product.type,
              brandId: cv.product.brandId,
              brand: cv.product.brand,
            },
          };
        });

        const incomingBundlePrice =
          data.variants && data.variants.length > 0
            ? data.variants[0].price
            : existingProduct.price;

        const validation = validateBundleRules(componentsForValidation, incomingBundlePrice);
        if (!validation.valid) {
          throw new Error(validation.error || "Bundle rules validation failed");
        }

        bundleDerivedStock = calculateBundleStock(componentsForValidation);

        // Delete previous bundle items and recreate
        await tx.bundleItem.deleteMany({ where: { bundleId: params.id } });
        await tx.bundleItem.createMany({
          data: data.bundleItems.map((bi, i) => ({
            bundleId: params.id,
            variantId: bi.variantId,
            quantity: bi.quantity,
            sortOrder: bi.sortOrder ?? i,
          })),
        });
      }

      if (data.variants !== undefined) {
        const incoming = data.variants;
        const existing = await tx.productVariant.findMany({
          where: { productId: params.id },
        });
        const byId = new Map(existing.map((v) => [v.id, v]));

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

        const toDelete = existing.filter((e) => !used.has(e.id));
        if (toDelete.length > 0) {
          if (productType !== "BUNDLE") {
            for (const delV of toDelete) {
              if (delV.stock > 0) {
                await recordStockEvent(tx, {
                  productId: params.id,
                  variantId: null,
                  delta: -delV.stock,
                  reason: "MANUAL_EDIT",
                  actorEmail: adminUser.email || null,
                });
              }
            }
          }
          await tx.productVariant.deleteMany({
            where: { id: { in: toDelete.map((v) => v.id) } },
          });
        }

        const defaultIndex = Math.max(
          0,
          incoming.findIndex((v) => v.isDefault)
        );
        defaultPrice = incoming[defaultIndex].price;

        for (let i = 0; i < incoming.length; i++) {
          const v = incoming[i];
          const match = matches[i];
          const variantStock =
            productType === "BUNDLE" && bundleDerivedStock !== undefined
              ? bundleDerivedStock
              : v.stock;

          if (!match) {
            const createdVariant = await tx.productVariant.create({
              data: {
                productId: params.id,
                size: v.size,
                price: v.price,
                stock: variantStock,
                isDefault: i === defaultIndex,
                sortOrder: i,
              },
            });
            if (productType !== "BUNDLE" && variantStock > 0) {
              await recordStockEvent(tx, {
                productId: params.id,
                variantId: createdVariant.id,
                delta: variantStock,
                reason: "MANUAL_EDIT",
                actorEmail: adminUser.email || null,
              });
            }
            continue;
          }

          const hasBaseline = v.initialStock !== undefined;
          const delta = hasBaseline ? v.stock - (v.initialStock as number) : 0;

          const updated = await tx.productVariant.update({
            where: { id: match.id },
            data: {
              size: v.size,
              price: v.price,
              isDefault: i === defaultIndex,
              sortOrder: i,
              ...(productType === "BUNDLE" && bundleDerivedStock !== undefined
                ? { stock: bundleDerivedStock }
                : hasBaseline
                ? delta !== 0
                  ? { stock: { increment: delta } }
                  : {}
                : { stock: v.stock }),
            },
          });
          let finalStock = updated.stock;
          if (updated.stock < 0) {
            await tx.productVariant.update({
              where: { id: match.id },
              data: { stock: 0 },
            });
            finalStock = 0;
          }
          if (productType !== "BUNDLE") {
            const actualDelta = finalStock - match.stock;
            if (actualDelta !== 0) {
              await recordStockEvent(tx, {
                productId: params.id,
                variantId: match.id,
                delta: actualDelta,
                reason: "MANUAL_EDIT",
                actorEmail: adminUser.email || null,
              });
            }
          }
        }
      }

      await tx.product.update({
        where: { id: params.id },
        data: {
          ...(data.name !== undefined && { name: data.name }),
          ...(data.nameAr !== undefined && { nameAr: data.nameAr?.trim() || null }),
          ...(data.slug !== undefined && { slug: data.slug }),
          ...(data.description !== undefined && { description: data.description }),
          ...(data.descriptionAr !== undefined && { descriptionAr: data.descriptionAr?.trim() || null }),
          ...(data.type !== undefined && { type: data.type }),
          ...(data.brandId !== undefined && { brandId: data.brandId || null }),
          ...(data.comparePrice !== undefined && { comparePrice: data.comparePrice }),
          ...(data.imageUrl !== undefined && { imageUrl: data.imageUrl }),
          ...(data.imageAlt !== undefined && {
            imageAlt: data.imageAlt?.trim() || data.name || existingProduct.name,
          }),
          ...(data.imageAltAr !== undefined && {
            imageAltAr: data.imageAltAr?.trim() || null,
          }),
          ...(data.lowStockThreshold !== undefined && {
            lowStockThreshold: data.lowStockThreshold,
          }),
          ...(data.startsAt !== undefined && {
            startsAt: data.startsAt ? new Date(data.startsAt) : null,
          }),
          ...(data.endsAt !== undefined && {
            endsAt: data.endsAt ? new Date(data.endsAt) : null,
          }),
          ...(data.images !== undefined && { images: JSON.stringify(data.images) }),
          ...(data.gender !== undefined && { gender: data.gender }),
          ...(data.categoryId !== undefined && { categoryId: data.categoryId || null }),
          ...(data.concentration !== undefined && { concentration: data.concentration || null }),
          ...(data.fragranceFamily !== undefined && { fragranceFamily: data.fragranceFamily || null }),
          ...(data.fragranceFamilyAr !== undefined && { fragranceFamilyAr: data.fragranceFamilyAr?.trim() || null }),
          ...(data.topNotes !== undefined && { topNotes: data.topNotes || null }),
          ...(data.topNotesAr !== undefined && { topNotesAr: data.topNotesAr?.trim() || null }),
          ...(data.heartNotes !== undefined && { heartNotes: data.heartNotes || null }),
          ...(data.heartNotesAr !== undefined && { heartNotesAr: data.heartNotesAr?.trim() || null }),
          ...(data.baseNotes !== undefined && { baseNotes: data.baseNotes || null }),
          ...(data.baseNotesAr !== undefined && { baseNotesAr: data.baseNotesAr?.trim() || null }),
          ...(data.skinType !== undefined && { skinType: data.skinType || null }),
          ...(data.skinTypeAr !== undefined && { skinTypeAr: data.skinTypeAr?.trim() || null }),
          ...(data.keyIngredients !== undefined && { keyIngredients: data.keyIngredients || null }),
          ...(data.keyIngredientsAr !== undefined && { keyIngredientsAr: data.keyIngredientsAr?.trim() || null }),
          ...(data.howToUse !== undefined && { howToUse: data.howToUse || null }),
          ...(data.howToUseAr !== undefined && { howToUseAr: data.howToUseAr?.trim() || null }),
          ...(data.notesAr !== undefined && { notesAr: data.notesAr?.trim() || null }),
          ...(data.notes !== undefined && {
            notes: data.notes ? JSON.stringify(data.notes) : null,
          }),
          ...(data.isFeatured !== undefined && { isFeatured: data.isFeatured }),
          ...(data.isBestSeller !== undefined && { isBestSeller: data.isBestSeller }),
          ...(data.isNew !== undefined && { isNew: data.isNew }),
          ...(data.isActive !== undefined && { isActive: data.isActive }),
          ...(defaultPrice !== undefined && { price: defaultPrice }),
          ...(bundleDerivedStock !== undefined && { stock: bundleDerivedStock }),
        },
      });

      if (data.variants !== undefined && productType !== "BUNDLE") {
        await syncProductStock(tx, params.id);
      }

      return tx.product.findUniqueOrThrow({
        where: { id: params.id },
        include: productInclude,
      });
    });

    revalidateCatalog();
    await logActivity({
      actorId: adminUser.id,
      actorEmail: adminUser.email,
      action: product.type === "BUNDLE" ? "BUNDLE_UPDATED" : "PRODUCT_UPDATED",
      entityType: product.type === "BUNDLE" ? "Bundle" : "Product",
      entityId: product.id,
      summary: `Updated ${product.type === "BUNDLE" ? "bundle" : "product"} ${product.name}`,
    });

    return NextResponse.json(enrichProductWithBundleData(product));
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }
    const message = error instanceof Error ? error.message : "Failed to update product";
    console.error("Product update failed:", error);
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const guard = await requireRole("OWNER");
  if (!guard.ok) return guard.response;
  const adminUser = guard.user;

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
      await logActivity({
        actorId: adminUser.id,
        actorEmail: adminUser.email,
        action: "PRODUCT_ARCHIVED",
        entityType: "Product",
        entityId: params.id,
        summary: `Archived product ${params.id} (has order history)`,
      });
      return NextResponse.json({ softDeleted: true });
    }

    await prisma.product.delete({ where: { id: params.id } });
    revalidateCatalog();
    await logActivity({
      actorId: adminUser.id,
      actorEmail: adminUser.email,
      action: "PRODUCT_DELETED",
      entityType: "Product",
      entityId: params.id,
      summary: `Deleted product ${params.id}`,
    });
    return NextResponse.json({ deleted: true });
  } catch {
    return NextResponse.json({ error: "Failed to delete product" }, { status: 500 });
  }
}
