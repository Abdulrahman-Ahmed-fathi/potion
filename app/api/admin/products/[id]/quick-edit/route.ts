import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { syncProductStock } from "@/lib/inventory";
import { revalidateCatalog } from "@/lib/revalidate";

const quickEditSchema = z.object({
  variantId: z.string(),
  price: z.coerce.number().positive(),
  stock: z.coerce.number().int().min(0),
});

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
      await tx.productVariant.update({
        where: { id: variantId },
        data: { price, stock },
      });

      if (variant.isDefault) {
        await tx.product.update({
          where: { id: params.id },
          data: { price },
        });
      }

      await syncProductStock(tx, params.id);
    });

    revalidateCatalog();

    return NextResponse.json({ success: true, price, stock });
  } catch (error) {
    console.error("Quick edit failed:", error);
    return NextResponse.json({ error: "Failed to update variant" }, { status: 500 });
  }
}

