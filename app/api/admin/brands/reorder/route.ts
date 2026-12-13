import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { revalidateCatalog } from "@/lib/revalidate";
import { logActivity } from "@/lib/activity-log";

const reorderSchema = z.object({
  items: z.array(
    z.object({
      id: z.string(),
      sortOrder: z.number().int(),
    })
  ),
});

export async function POST(request: NextRequest) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;
  const adminUser = guard.user;

  try {
    const body = await request.json();
    const parsed = reorderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid data", details: parsed.error.flatten() }, { status: 400 });
    }

    await prisma.$transaction(
      parsed.data.items.map((item) =>
        prisma.brand.update({
          where: { id: item.id },
          data: { sortOrder: item.sortOrder },
        })
      )
    );

    revalidateCatalog();
    await logActivity({
      actorId: adminUser.id,
      actorEmail: adminUser.email,
      action: "BRANDS_REORDERED",
      entityType: "Brand",
      summary: `Reordered ${parsed.data.items.length} brand(s)`,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to reorder brands:", error);
    return NextResponse.json({ error: "Failed to reorder brands" }, { status: 500 });
  }
}

