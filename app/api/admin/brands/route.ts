import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { brandSchema } from "@/lib/validations";
import { revalidateCatalog } from "@/lib/revalidate";
import { logActivity } from "@/lib/activity-log";

export async function GET() {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  try {
    const brands = await prisma.brand.findMany({
      include: {
        _count: {
          select: { products: true },
        },
      },
      orderBy: [{ isOwn: "desc" }, { sortOrder: "asc" }, { name: "asc" }],
    });
    return NextResponse.json(brands);
  } catch (error) {
    console.error("Failed to fetch brands:", error);
    return NextResponse.json({ error: "BRANDS_FETCH_FAILED" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;
  const adminUser = guard.user;

  try {
    const body = await request.json();
    const parsed = brandSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "INVALID_DATA", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const data = parsed.data;

    // Check slug and name uniqueness
    const existing = await prisma.brand.findFirst({
      where: {
        OR: [{ name: data.name }, { slug: data.slug }],
      },
    });

    if (existing) {
      return NextResponse.json(
        { error: "BRAND_EXISTS" },
        { status: 409 }
      );
    }

    const brand = await prisma.brand.create({
      data: {
        name: data.name.trim(),
        nameAr: data.nameAr?.trim() || null,
        slug: data.slug.trim().toLowerCase(),
        logoUrl: data.logoUrl || null,
        coverImageUrl: data.coverImageUrl || null,
        description: data.description || null,
        descriptionAr: data.descriptionAr?.trim() || null,
        isOwn: data.isOwn ?? false,
        isActive: data.isActive ?? true,
        sortOrder: data.sortOrder ?? 0,
      },
      include: {
        _count: { select: { products: true } },
      },
    });

    revalidateCatalog();
    await logActivity({
      actorId: adminUser.id,
      actorEmail: adminUser.email,
      action: "BRAND_CREATED",
      entityType: "Brand",
      entityId: brand.id,
      summary: `Created brand ${brand.name}`,
    });

    return NextResponse.json(brand, { status: 201 });
  } catch (error) {
    console.error("Failed to create brand:", error);
    return NextResponse.json({ error: "BRAND_CREATE_FAILED" }, { status: 500 });
  }
}

