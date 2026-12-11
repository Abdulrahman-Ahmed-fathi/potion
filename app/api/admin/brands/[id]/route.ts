import { NextRequest, NextResponse } from "next/server";
import { requireAdmin, requireRole } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { brandPatchSchema } from "@/lib/validations";
import { revalidateCatalog } from "@/lib/revalidate";
import { logActivity } from "@/lib/activity-log";

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  try {
    const brand = await prisma.brand.findUnique({
      where: { id: params.id },
      include: {
        products: {
          select: { id: true, name: true, slug: true, isActive: true },
        },
        _count: { select: { products: true } },
      },
    });

    if (!brand) {
      return NextResponse.json({ error: "Brand not found" }, { status: 404 });
    }

    return NextResponse.json(brand);
  } catch (error) {
    console.error("Failed to fetch brand:", error);
    return NextResponse.json({ error: "Failed to fetch brand" }, { status: 500 });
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
    const parsed = brandPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid data", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const data = parsed.data;

    // Check slug or name uniqueness against other brands
    if (data.name || data.slug) {
      const existing = await prisma.brand.findFirst({
        where: {
          AND: [
            { id: { not: params.id } },
            {
              OR: [
                ...(data.name ? [{ name: data.name }] : []),
                ...(data.slug ? [{ slug: data.slug }] : []),
              ],
            },
          ],
        },
      });

      if (existing) {
        const field =
          data.name && existing.name.toLowerCase() === data.name.toLowerCase()
            ? "name"
            : "slug";
        return NextResponse.json(
          { error: `Brand ${field} already exists` },
          { status: 409 }
        );
      }
    }

    const brand = await prisma.brand.update({
      where: { id: params.id },
      data: {
        ...(data.name !== undefined && { name: data.name.trim() }),
        ...(data.nameAr !== undefined && { nameAr: data.nameAr?.trim() || null }),
        ...(data.slug !== undefined && { slug: data.slug.trim().toLowerCase() }),
        ...(data.logoUrl !== undefined && { logoUrl: data.logoUrl || null }),
        ...(data.coverImageUrl !== undefined && { coverImageUrl: data.coverImageUrl || null }),
        ...(data.description !== undefined && { description: data.description || null }),
        ...(data.descriptionAr !== undefined && { descriptionAr: data.descriptionAr?.trim() || null }),
        ...(data.isOwn !== undefined && { isOwn: data.isOwn }),
        ...(data.isActive !== undefined && { isActive: data.isActive }),
        ...(data.sortOrder !== undefined && { sortOrder: data.sortOrder }),
      },
      include: {
        _count: { select: { products: true } },
      },
    });

    revalidateCatalog();
    await logActivity({
      actorId: adminUser.id,
      actorEmail: adminUser.email,
      action: "BRAND_UPDATED",
      entityType: "Brand",
      entityId: brand.id,
      summary: `Updated brand ${brand.name}`,
    });

    return NextResponse.json(brand);
  } catch (error) {
    console.error("Failed to update brand:", error);
    return NextResponse.json({ error: "Failed to update brand" }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const guard = await requireRole("OWNER");
  if (!guard.ok) return guard.response;
  const adminUser = guard.user;

  try {
    let moveToId = request.nextUrl.searchParams.get("moveToId")?.trim() || "";
    if (!moveToId) {
      const body = await request.json().catch(() => null);
      if (body && typeof body.moveToId === "string") {
        moveToId = body.moveToId.trim();
      }
    }

    const productCount = await prisma.product.count({
      where: { brandId: params.id },
    });

    if (productCount > 0 && !moveToId) {
      return NextResponse.json(
        {
          error: `Cannot delete brand that still has ${productCount} product${
            productCount > 1 ? "s" : ""
          }. Move its products to another brand first.`,
          productCount,
          requiresMove: true,
        },
        { status: 409 }
      );
    }

    if (moveToId) {
      if (moveToId === params.id) {
        return NextResponse.json(
          { error: "Cannot move products to the brand being deleted." },
          { status: 400 }
        );
      }
      const targetBrand = await prisma.brand.findUnique({ where: { id: moveToId } });
      if (!targetBrand) {
        return NextResponse.json(
          { error: "Target brand not found." },
          { status: 404 }
        );
      }
    }

    await prisma.$transaction(async (tx) => {
      if (productCount > 0 && moveToId) {
        await tx.product.updateMany({
          where: { brandId: params.id },
          data: { brandId: moveToId },
        });
      }
      await tx.brand.delete({
        where: { id: params.id },
      });
    });

    revalidateCatalog();
    await logActivity({
      actorId: adminUser.id,
      actorEmail: adminUser.email,
      action: "BRAND_DELETED",
      entityType: "Brand",
      entityId: params.id,
      summary: moveToId
        ? `Moved ${productCount} product(s) to brand ${moveToId} and deleted brand ${params.id}`
        : `Deleted brand ${params.id}`,
    });

    return NextResponse.json({ deleted: true, movedProducts: moveToId ? productCount : 0 });
  } catch (error) {
    console.error("Failed to delete brand:", error);
    return NextResponse.json({ error: "Failed to delete brand" }, { status: 500 });
  }
}
