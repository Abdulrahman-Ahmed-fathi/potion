import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { getAllPolicyPages } from "@/lib/policies";
import { policyPageUpdateSchema } from "@/lib/validations";
import { logActivity } from "@/lib/activity-log";

export const dynamic = "force-dynamic";

export async function GET() {
  const guard = await requireRole("OWNER");
  if (!guard.ok) return guard.response;

  const policies = await getAllPolicyPages();
  return NextResponse.json(policies);
}

export async function PUT(request: NextRequest) {
  const guard = await requireRole("OWNER");
  if (!guard.ok) return guard.response;
  const adminUser = guard.user;

  try {
    const body = await request.json();
    const parsed = policyPageUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid policy data", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { slug, titleEn, titleAr, bodyEn, bodyAr, isPublished } = parsed.data;
    const saved = await prisma.policyPage.upsert({
      where: { slug },
      update: { titleEn, titleAr, bodyEn, bodyAr, isPublished: Boolean(isPublished) },
      create: { slug, titleEn, titleAr, bodyEn, bodyAr, isPublished: Boolean(isPublished) },
    });

    revalidatePath(`/policies/${slug}`);
    revalidatePath(`/ar/policies/${slug}`);
    revalidatePath(`/en/policies/${slug}`);
    revalidatePath("/", "layout");

    await logActivity({
      actorId: adminUser.id,
      actorEmail: adminUser.email,
      action: "POLICY_UPDATED",
      entityType: "PolicyPage",
      entityId: slug,
      summary: `Updated policy page "${slug}" (${saved.isPublished ? "published" : "draft"})`,
    });

    return NextResponse.json(saved);
  } catch (error) {
    console.error("Failed to save policy page:", error);
    return NextResponse.json({ error: "Failed to save policy page" }, { status: 500 });
  }
}
