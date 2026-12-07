import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { revalidateCatalog } from "@/lib/revalidate";
import { logActivity } from "@/lib/activity-log";

const bulkSchema = z.object({
  productIds: z.array(z.string()).min(1),
  action: z.enum(["activate", "deactivate"]),
});

export async function POST(request: NextRequest) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;
  const adminUser = guard.user;

  try {
    const body = await request.json();
    if (
      body &&
      typeof body === "object" &&
      (body as Record<string, unknown>).action === "delete" &&
      adminUser.role !== "OWNER"
    ) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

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
    await logActivity({
      actorId: adminUser.id,
      actorEmail: adminUser.email,
      action: "PRODUCT_BULK_UPDATED",
      entityType: "Product",
      summary: `Bulk ${action}d ${result.count} product(s)`,
      meta: { action, count: result.count, productIds },
    });

    return NextResponse.json({ success: true, count: result.count, isActive });
  } catch (error) {
    console.error("Bulk action failed:", error);
    return NextResponse.json({ error: "Failed to perform bulk action" }, { status: 500 });
  }
}
