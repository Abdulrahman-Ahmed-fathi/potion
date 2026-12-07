import { NextRequest, NextResponse } from "next/server";
import { requireAdmin, requireRole } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { categoryPatchSchema } from "@/lib/validations";
import { revalidateCatalog } from "@/lib/revalidate";
import { logActivity } from "@/lib/activity-log";
import { Prisma } from "@prisma/client";

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;
  const adminUser = guard.user;

  try {
    const body = await request.json();
    const parsed = categoryPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid category data", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const category = await prisma.category.update({
      where: { id: params.id },
      data: parsed.data,
    });

    revalidateCatalog();
    await logActivity({
      actorId: adminUser.id,
      actorEmail: adminUser.email,
      action: "CATEGORY_UPDATED",
      entityType: "Category",
      entityId: category.id,
      summary: `Updated category ${category.name}`,
    });

    return NextResponse.json(category);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002") {
        return NextResponse.json(
          { error: "A category with this name already exists" },
          { status: 409 }
        );
      }
      if (error.code === "P2025") {
        return NextResponse.json({ error: "Category not found" }, { status: 404 });
      }
    }
    console.error("Category update failed:", error);
    return NextResponse.json({ error: "Failed to update category" }, { status: 500 });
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

    const count = await prisma.product.count({ where: { categoryId: params.id } });
    if (count > 0 && !moveToId) {
      return NextResponse.json(
        {
          error: `Cannot delete category that still has ${count} product${
            count > 1 ? "s" : ""
          }. Move its products to another category first.`,
          productCount: count,
          requiresMove: true,
        },
        { status: 409 }
      );
    }

    if (moveToId) {
      if (moveToId === params.id) {
        return NextResponse.json(
          { error: "Cannot move products to the category being deleted." },
          { status: 400 }
        );
      }
      const targetCategory = await prisma.category.findUnique({ where: { id: moveToId } });
      if (!targetCategory) {
        return NextResponse.json({ error: "Target category not found." }, { status: 404 });
      }
    }

    await prisma.$transaction(async (tx) => {
      if (count > 0 && moveToId) {
        await tx.product.updateMany({
          where: { categoryId: params.id },
          data: { categoryId: moveToId },
        });
      }
      await tx.category.delete({ where: { id: params.id } });
    });

    revalidateCatalog();
    await logActivity({
      actorId: adminUser.id,
      actorEmail: adminUser.email,
      action: "CATEGORY_DELETED",
      entityType: "Category",
      entityId: params.id,
      summary: moveToId
        ? `Moved ${count} product(s) to category ${moveToId} and deleted category ${params.id}`
        : `Deleted category ${params.id}`,
    });

    return NextResponse.json({ deleted: true, movedProducts: moveToId ? count : 0 });
  } catch {
    return NextResponse.json({ error: "Failed to delete category" }, { status: 500 });
  }
}
