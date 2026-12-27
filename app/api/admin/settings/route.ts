import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { withDbRetry, is503Error } from "@/lib/db-retry";
import { settingsSchema } from "@/lib/validations";
import { parseJsonArray } from "@/lib/utils";
import { revalidateSettings } from "@/lib/revalidate";
import { logActivity } from "@/lib/activity-log";

import type { SiteSettings } from "@prisma/client";

function formatSettingsResponse(settings: SiteSettings) {
  return {
    ...settings,
    aboutGalleryImages: parseJsonArray(settings.aboutGalleryImages),
    mapLocations: parseJsonArray(settings.mapLocations),
    trustStripItems: parseJsonArray(settings.trustStripItems),
    trustStripItemsAr: parseJsonArray(settings.trustStripItemsAr || "[]"),
    homepageSections: parseJsonArray(settings.homepageSections),
    featuredBundleIds: parseJsonArray(settings.featuredBundleIds),
    featuredCategoryIds: parseJsonArray(settings.featuredCategoryIds),
    featuredBrandIds: parseJsonArray(settings.featuredBrandIds),
  };
}

export async function GET() {
  const guard = await requireRole("OWNER");
  if (!guard.ok) return guard.response;

  try {
    // Atomic get-or-create (no "unique constraint on id" race on first run).
    const settings = await withDbRetry(() =>
      prisma.siteSettings.upsert({
        where: { id: "singleton" },
        update: {},
        create: { id: "singleton" },
      })
    );
    return NextResponse.json(formatSettingsResponse(settings));
  } catch (error) {
    if (is503Error(error)) {
      return NextResponse.json({ error: "DATABASE_UNAVAILABLE" }, { status: 503 });
    }
    return NextResponse.json({ error: "SETTINGS_FETCH_FAILED" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  const guard = await requireRole("OWNER");
  if (!guard.ok) return guard.response;
  const adminUser = guard.user;

  try {
    const body = await request.json();
    const parsed = settingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "INVALID_DATA", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const {
      aboutGalleryImages,
      mapLocations,
      trustStripItems,
      trustStripItemsAr,
      homepageSections,
      featuredBundleIds,
      featuredCategoryIds,
      featuredBrandIds,
      ...rest
    } = parsed.data;

    const data = {
      ...rest,
      aboutGalleryImages: JSON.stringify(aboutGalleryImages || []),
      mapLocations: JSON.stringify(mapLocations || []),
      trustStripItems: JSON.stringify(trustStripItems || []),
      trustStripItemsAr: JSON.stringify(trustStripItemsAr || []),
      homepageSections: JSON.stringify(homepageSections || []),
      featuredBundleIds: JSON.stringify(featuredBundleIds || []),
      featuredCategoryIds: JSON.stringify(featuredCategoryIds || []),
      featuredBrandIds: JSON.stringify(featuredBrandIds || []),
    };

    const settings = await prisma.siteSettings.upsert({
      where: { id: "singleton" },
      update: data,
      create: { id: "singleton", ...data },
    });

    revalidateSettings();
    await logActivity({
      actorId: adminUser.id,
      actorEmail: adminUser.email,
      action: "SETTINGS_UPDATED",
      entityType: "SiteSettings",
      entityId: "singleton",
      summary: "Updated site settings",
    });

    return NextResponse.json(formatSettingsResponse(settings));
  } catch {
    return NextResponse.json({ error: "SETTINGS_UPDATE_FAILED" }, { status: 500 });
  }
}
