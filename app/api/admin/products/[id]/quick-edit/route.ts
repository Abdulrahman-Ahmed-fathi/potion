import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { syncProductStock, recordStockEvent } from "@/lib/inventory";
import { revalidateCatalog } from "@/lib/revalidate";
import { logActivity } from "@/lib/activity-log";

const quickEditSchema = z.object({
  variantId: z.string(),
  price: z.coerce.number().positive(),
  stock: z.coerce.number().int().min(0),
});

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;
  const adminUser = guard.user;

  try {
    const body = await request.json();
    const parsed = quickEditSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid data", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { variantId, price, stock } = parsed.data;

    const variant = await prisma.productVariant.findFirst({
      where: { id: variantId, productId: params.id },
    });

    if (!variant) {
      return NextResponse.json({ error: "Variant not found" }, { status: 404 });
    }

    await prisma.$transaction(async (tx) => {
      const delta = stock - variant.stock;
      await tx.productVariant.update({
        where: { id: variantId },
        data: { price, stock },
      });

      if (delta !== 0) {
        await recordStockEvent(tx, {
          productId: params.id,
          variantId,
          delta,
          reason: "MANUAL_EDIT",
          actorEmail: adminUser.email || null,
        });
      }

      if (variant.isDefault) {
        await tx.product.update({
          where: { id: params.id },
          data: { price },
        });
      }

      await syncProductStock(tx, params.id);
    });

    revalidateCatalog();
    await logActivity({
      actorId: adminUser.id,
      actorEmail: adminUser.email,
      action: "PRODUCT_QUICK_EDITED",
      entityType: "Product",
      entityId: params.id,
      summary: `Quick-edited price/stock on product ${params.id}`,
      meta: { variantId: parsed.data.variantId, price, stock },
    });

    return NextResponse.json({ success: true, price, stock });
  } catch (error) {
    console.error("Quick edit failed:", error);
    return NextResponse.json({ error: "Failed to update variant" }, { status: 500 });
  }
}

