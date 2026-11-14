import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { revalidateCatalog } from "@/lib/revalidate";

const bulkSchema = z.object({
  productIds: z.array(z.string()).min(1),
  action: z.enum(["activate", "deactivate"]),
});

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = bulkSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid data", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { productIds, action } = parsed.data;
    const isActive = action === "activate";

    const result = await prisma.product.updateMany({
      where: { id: { in: productIds } },
      data: { isActive },
    });

    revalidateCatalog();

    return NextResponse.json({ success: true, count: result.count, isActive });
  } catch (error) {
    console.error("Bulk action failed:", error);
    return NextResponse.json({ error: "Failed to perform bulk action" }, { status: 500 });
  }
}

