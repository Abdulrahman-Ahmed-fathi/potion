import { NextResponse } from "next/server";
import { requireRole } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { buildProductsCsv } from "@/lib/products-csv";

export const dynamic = "force-dynamic";

export async function GET() {
  const guard = await requireRole("OWNER");
  if (!guard.ok) return guard.response;

  try {
    const products = await prisma.product.findMany({
      where: { type: { not: "BUNDLE" } },
      include: {
        brand: { select: { slug: true } },
        category: { select: { slug: true } },
        variants: { orderBy: { sortOrder: "asc" } },
      },
      orderBy: [{ createdAt: "desc" }],
    });

    const csv = buildProductsCsv(products);

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="products-${new Date().toISOString().slice(0, 10)}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("Failed to export products CSV:", error);
    return NextResponse.json({ error: "Failed to export products" }, { status: 500 });
  }
}
