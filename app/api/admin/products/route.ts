import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { withDbRetry, is503Error } from "@/lib/db-retry";
import { productSchema } from "@/lib/validations";
import { revalidateCatalog } from "@/lib/revalidate";
import { logActivity } from "@/lib/activity-log";
import {
  calculateBundleStock,
  validateBundleRules,
  type BundleComponentInput,
} from "@/lib/bundle";
import { syncProductStock, recordStockEvent } from "@/lib/inventory";
import { suggestAvailableSlug } from "@/lib/products-helpers";
import { enrichProductWithBundleData, enrichProductsWithBundles, productInclude } from "@/lib/products";
import { createServerTiming } from "@/lib/server-timing";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const timing = createServerTiming();
  const guard = await timing.time("auth", () => requireAdmin());
  if (!guard.ok) return guard.response;

  try {
    const { searchParams } = request.nextUrl;
    const search = searchParams.get("search");
    const categoryId = searchParams.get("categoryId");
    const brandId = searchParams.get("brandId");
    const type = searchParams.get("type");
    const active = searchParams.get("active");

    const where: Record<string, unknown> = {};
    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { description: { contains: search, mode: "insensitive" } },
        { brand: { name: { contains: search, mode: "insensitive" } } },
      ];
    }
    if (categoryId) where.categoryId = categoryId;
    if (brandId) where.brandId = brandId;
    if (type) where.type = type;
    if (active !== null && active !== undefined && active !== "") {
      where.isActive = active === "true";
    }

    const pageParam = searchParams.get("page");
    const isPaginated = pageParam !== null || searchParams.get("paginated") === "true";
    const page = Math.max(1, Number(pageParam) || 1);
    const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit")) || 20));

    const listSelect = {
      id: true,
      name: true,
      slug: true,
      description: true,
      type: true,
      price: true,
      comparePrice: true,
      stock: true,
      lowStockThreshold: true,
      imageUrl: true,
      imageAlt: true,
      imageAltAr: true,
      images: true,
      gender: true,
      isActive: true,
      isFeatured: true,
      isBestSeller: true,
      isNew: true,
      startsAt: true,
      endsAt: true,
      createdAt: true,
      brandId: true,
      categoryId: true,
      brand: { select: { id: true, name: true, slug: true, isOwn: true } },
      category: { select: { id: true, name: true, slug: true } },
      variants: {
        select: {
          id: true,
          size: true,
          price: true,
          stock: true,
          isDefault: true,
          sortOrder: true,
        },
        orderBy: { sortOrder: "asc" as const },
      },
      _count: { select: { orderItems: true } },
    };

    if (isPaginated) {
      const [products, total] = await timing.time("db", () =>
        withDbRetry(() =>
          Promise.all([
            prisma.product.findMany({
              where,
              select: listSelect,
              orderBy: { createdAt: "desc" },
              skip: (page - 1) * limit,
              take: limit,
            }),
            prisma.product.count({ where }),
          ])
        )
      );

      const enriched = await enrichProductsWithBundles(products as never);
      const response = NextResponse.json({
        products: enriched,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      });
      response.headers.set("Server-Timing", timing.header());
      return response;
    }

    const products = await timing.time("db", () =>
      withDbRetry(() =>
        prisma.product.findMany({
          where,
          select: listSelect,
          orderBy: { createdAt: "desc" },
        })
      )
    );

    const response = NextResponse.json(products);
    response.headers.set("Server-Timing", timing.header());
    return response;
  } catch (error) {
    if (is503Error(error)) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    console.error("Failed to fetch products:", error);
    return NextResponse.json({ error: "Failed to fetch products" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;
  const adminUser = guard.user;

  try {
    const body = await request.json();
    const parsed = productSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid product data", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const existing = await prisma.product.findUnique({
      where: { slug: data.slug },
    });
    if (existing) {
      const suggestedSlug = await suggestAvailableSlug(prisma, data.slug);
      return NextResponse.json(
        { error: "This slug is already in use.", suggestedSlug },
        { status: 409 }
      );
    }

    const primaryVariant = data.variants.find((v) => v.isDefault) || data.variants[0];
    let totalStock = data.variants.reduce((sum, v) => sum + v.stock, 0);
    let resolvedBrandId = data.brandId || null;

    // Handle BUNDLE type specifics
    if (data.type === "BUNDLE") {
      if (!data.bundleItems || data.bundleItems.length < 2) {
        return NextResponse.json(
          { error: "A bundle requires at least 2 distinct component products." },
          { status: 400 }
        );
      }

      const variantIds = data.bundleItems.map((bi) => bi.variantId);
      const componentVariants = await prisma.productVariant.findMany({
        where: { id: { in: variantIds } },
        include: {
          product: {
            include: { brand: true },
          },
        },
      });

      if (componentVariants.length !== variantIds.length) {
        return NextResponse.json(
          { error: "One or more selected bundle components could not be found." },
          { status: 400 }
        );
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

      const bundlePrice = primaryVariant.price;
      const validation = validateBundleRules(componentsForValidation, bundlePrice);
      if (!validation.valid) {
        return NextResponse.json({ error: validation.error }, { status: 400 });
      }

      // Automatically determine brand of the bundle from its components
      const firstComponent = componentsForValidation[0];
      if (firstComponent.product?.brand?.isOwn) {
        const ownBrand = await prisma.brand.findFirst({ where: { isOwn: true } });
        if (ownBrand) resolvedBrandId = ownBrand.id;
      } else if (firstComponent.product?.brandId) {
        resolvedBrandId = firstComponent.product.brandId;
      }

      totalStock = calculateBundleStock(componentsForValidation);
    }

    const product = await prisma.$transaction(async (tx) => {
      const created = await tx.product.create({
        data: {
          name: data.name,
          nameAr: data.nameAr?.trim() || null,
          slug: data.slug,
          description: data.description,
          descriptionAr: data.descriptionAr?.trim() || null,
          type: data.type || "PERFUME",
          brandId: resolvedBrandId,
          price: primaryVariant.price,
          comparePrice: data.comparePrice,
          stock: totalStock,
          lowStockThreshold: data.lowStockThreshold ?? 3,
          imageUrl: data.imageUrl,
          imageAlt: data.imageAlt?.trim() || data.name,
          imageAltAr: data.imageAltAr?.trim() || null,
          images: JSON.stringify(data.images || []),
          gender: data.gender,
          categoryId: data.categoryId || null,
          concentration: data.concentration || null,
          fragranceFamily: data.fragranceFamily || null,
          fragranceFamilyAr: data.fragranceFamilyAr?.trim() || null,
          topNotes: data.topNotes || null,
          topNotesAr: data.topNotesAr?.trim() || null,
          heartNotes: data.heartNotes || null,
          heartNotesAr: data.heartNotesAr?.trim() || null,
          baseNotes: data.baseNotes || null,
          baseNotesAr: data.baseNotesAr?.trim() || null,
          skinType: data.skinType || null,
          skinTypeAr: data.skinTypeAr?.trim() || null,
          keyIngredients: data.keyIngredients || null,
          keyIngredientsAr: data.keyIngredientsAr?.trim() || null,
          howToUse: data.howToUse || null,
          howToUseAr: data.howToUseAr?.trim() || null,
          notes: data.notes ? JSON.stringify(data.notes) : null,
          notesAr: data.notesAr?.trim() || null,
          isFeatured: data.isFeatured,
          isBestSeller: data.isBestSeller,
          isNew: data.isNew,
          isActive: data.isActive,
          startsAt: data.startsAt ? new Date(data.startsAt) : null,
          endsAt: data.endsAt ? new Date(data.endsAt) : null,
          variants: {
            create: data.variants.map((v, i) => ({
              size: v.size,
              price: v.price,
              stock: data.type === "BUNDLE" ? totalStock : v.stock,
              isDefault: v.isDefault,
              sortOrder: i,
            })),
          },
          ...(data.type === "BUNDLE" && data.bundleItems
            ? {
                bundleItems: {
                  create: data.bundleItems.map((bi, i) => ({
                    variantId: bi.variantId,
                    quantity: bi.quantity,
                    sortOrder: bi.sortOrder ?? i,
                  })),
                },
              }
            : {}),
        },
        include: productInclude,
      });

      if (created.type !== "BUNDLE") {
        for (const v of created.variants) {
          if (v.stock > 0) {
            await recordStockEvent(tx, {
              productId: created.id,
              variantId: v.id,
              delta: v.stock,
              reason: "MANUAL_EDIT",
              actorEmail: adminUser.email || null,
            });
          }
        }
        await syncProductStock(tx, created.id);
      }

      return created;
    });

    revalidateCatalog();
    await logActivity({
      actorId: adminUser.id,
      actorEmail: adminUser.email,
      action: product.type === "BUNDLE" ? "BUNDLE_CREATED" : "PRODUCT_CREATED",
      entityType: product.type === "BUNDLE" ? "Bundle" : "Product",
      entityId: product.id,
      summary: `Created ${product.type === "BUNDLE" ? "bundle" : "product"} ${product.name}`,
    });

    return NextResponse.json(enrichProductWithBundleData(product), { status: 201 });
  } catch (error) {
    console.error("Failed to create product:", error);
    return NextResponse.json({ error: "Failed to create product" }, { status: 500 });
  }
}
