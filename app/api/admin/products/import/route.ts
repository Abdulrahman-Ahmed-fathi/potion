import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import {
  PRODUCT_CSV_MAX_BYTES,
  previewProductsCsvImport,
  type ParsedCsvRow,
} from "@/lib/products-csv";
import { recordStockEvent, syncProductStock } from "@/lib/inventory";
import { revalidateCatalog } from "@/lib/revalidate";
import { logActivity } from "@/lib/activity-log";
import type { ProductType } from "@prisma/client";

export const dynamic = "force-dynamic";

const importSchema = z.object({
  mode: z.enum(["preview", "commit"]).default("preview"),
  csv: z.string().min(1, "CSV content is required"),
});

export async function POST(request: NextRequest) {
  const guard = await requireRole("OWNER");
  if (!guard.ok) return guard.response;
  const adminUser = guard.user;

  try {
    const rawText = await request.text();
    if (Buffer.byteLength(rawText, "utf8") > PRODUCT_CSV_MAX_BYTES + 4096) {
      return NextResponse.json(
        { error: "PAYLOAD_TOO_LARGE" },
        { status: 413 }
      );
    }

    let body: unknown;
    try {
      body = JSON.parse(rawText);
    } catch {
      return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
    }

    const parsed = importSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "INVALID_DATA", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const [existingProducts, brands, categories] = await Promise.all([
      prisma.product.findMany({
        include: {
          brand: { select: { id: true, slug: true } },
          category: { select: { id: true, slug: true } },
          variants: { orderBy: { sortOrder: "asc" } },
        },
      }),
      prisma.brand.findMany({ select: { id: true, slug: true } }),
      prisma.category.findMany({ select: { id: true, slug: true } }),
    ]);

    const brandMap = new Map(brands.map((b) => [b.slug.toLowerCase(), b.id]));
    const categoryMap = new Map(categories.map((c) => [c.slug.toLowerCase(), c.id]));

    const preview = previewProductsCsvImport(
      parsed.data.csv,
      existingProducts,
      new Set(brandMap.keys()),
      new Set(categoryMap.keys())
    );

    if (preview.error) {
      return NextResponse.json({ error: "INVALID_CSV", details: { formErrors: [preview.error] } }, { status: 400 });
    }

    if (parsed.data.mode === "preview") {
      return NextResponse.json({
        mode: "preview",
        summary: preview.summary,
        rows: preview.rows.map((r) => ({
          rowNumber: r.rowNumber,
          productSlug: r.productSlug,
          variantSize: r.variantSize,
          productName: r.productName,
          status: r.status,
          reason: r.reason,
          changes: r.changes,
        })),
      });
    }

    const actionableRows = preview.rows
      .filter((r) => (r.status === "new" || r.status === "changed") && r.parsed)
      .map((r) => r.parsed as ParsedCsvRow);

    if (actionableRows.length === 0) {
      return NextResponse.json({
        mode: "commit",
        applied: 0,
        summary: preview.summary,
      });
    }

    // Group by productSlug so new products with multiple variants create cleanly
    const bySlug = new Map<string, ParsedCsvRow[]>();
    for (const r of actionableRows) {
      const list = bySlug.get(r.productSlug) || [];
      list.push(r);
      bySlug.set(r.productSlug, list);
    }

    const result = await prisma.$transaction(
      async (tx) => {
        let createdProducts = 0;
        let updatedVariants = 0;
        let createdVariants = 0;

        for (const [slug, rows] of bySlug.entries()) {
          const head = rows[0];
          const brandId = head.brandSlug ? brandMap.get(head.brandSlug) ?? null : null;
          const categoryId = head.categorySlug ? categoryMap.get(head.categorySlug) ?? null : null;

          const existing = await tx.product.findUnique({
            where: { slug },
            include: { variants: true },
          });

          if (!existing) {
            const totalStock = rows.reduce((sum, r) => sum + r.variantStock, 0);
            const hasDefault = rows.some((r) => r.variantIsDefault);
            const created = await tx.product.create({
              data: {
                slug,
                name: head.productName,
                type: head.type as ProductType,
                brandId,
                categoryId,
                price: head.price,
                comparePrice: head.comparePrice,
                lowStockThreshold: head.lowStockThreshold,
                isActive: head.isActive,
                isFeatured: head.isFeatured,
                isBestSeller: head.isBestSeller,
                isNew: head.isNew,
                imageUrl: head.imageUrl,
                imageAlt: head.imageAlt || head.productName,
                description: head.description,
                stock: totalStock,
                variants: {
                  create: rows.map((r, idx) => ({
                    size: r.variantSize,
                    price: r.variantPrice,
                    stock: r.variantStock,
                    isDefault: hasDefault ? r.variantIsDefault : idx === 0,
                    sortOrder: idx,
                  })),
                },
              },
              include: { variants: true },
            });

            createdProducts += 1;
            createdVariants += created.variants.length;

            for (const v of created.variants) {
              if (v.stock > 0) {
                await recordStockEvent(tx, {
                  productId: created.id,
                  variantId: v.id,
                  delta: v.stock,
                  reason: "CSV_IMPORT",
                  actorEmail: adminUser.email || null,
                });
              }
            }
            continue;
          }

          if (existing.type === "BUNDLE") continue;

          await tx.product.update({
            where: { id: existing.id },
            data: {
              name: head.productName,
              price: head.price,
              comparePrice: head.comparePrice,
              lowStockThreshold: head.lowStockThreshold,
              isActive: head.isActive,
              isFeatured: head.isFeatured,
              isBestSeller: head.isBestSeller,
              isNew: head.isNew,
              imageUrl: head.imageUrl,
              imageAlt: head.imageAlt || head.productName,
              description: head.description,
              ...(brandId !== null ? { brandId } : {}),
              ...(categoryId !== null ? { categoryId } : {}),
            },
          });

          for (const r of rows) {
            const match = existing.variants.find(
              (v) => v.size.trim().toLowerCase() === r.variantSize.toLowerCase()
            );
            if (match) {
              const delta = r.variantStock - match.stock;
              await tx.productVariant.update({
                where: { id: match.id },
                data: {
                  price: r.variantPrice,
                  stock: r.variantStock,
                },
              });
              updatedVariants += 1;
              if (delta !== 0) {
                await recordStockEvent(tx, {
                  productId: existing.id,
                  variantId: match.id,
                  delta,
                  reason: "CSV_IMPORT",
                  actorEmail: adminUser.email || null,
                });
              }
            } else {
              const newVar = await tx.productVariant.create({
                data: {
                  productId: existing.id,
                  size: r.variantSize,
                  price: r.variantPrice,
                  stock: r.variantStock,
                  isDefault: r.variantIsDefault,
                  sortOrder: existing.variants.length + createdVariants,
                },
              });
              createdVariants += 1;
              if (newVar.stock > 0) {
                await recordStockEvent(tx, {
                  productId: existing.id,
                  variantId: newVar.id,
                  delta: newVar.stock,
                  reason: "CSV_IMPORT",
                  actorEmail: adminUser.email || null,
                });
              }
            }
          }

          await syncProductStock(tx, existing.id);
        }

        return { createdProducts, createdVariants, updatedVariants };
      },
      { maxWait: 10000, timeout: 30000 }
    );

    revalidateCatalog();
    await logActivity({
      actorId: adminUser.id,
      actorEmail: adminUser.email,
      action: "PRODUCTS_CSV_IMPORTED",
      entityType: "Product",
      summary: `Imported CSV: ${result.createdProducts} new product(s), ${result.createdVariants} new variant(s), ${result.updatedVariants} updated variant(s)`,
      meta: {
        summary: preview.summary,
        ...result,
      },
    });

    return NextResponse.json({
      mode: "commit",
      summary: preview.summary,
      ...result,
    });
  } catch (error) {
    console.error("Failed to import products CSV:", error);
    return NextResponse.json({ error: "PRODUCT_IMPORT_FAILED" }, { status: 500 });
  }
}
