import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { withDbRetry, is503Error } from "@/lib/db-retry";
import { settingsSchema } from "@/lib/validations";
import { parseJsonArray } from "@/lib/utils";
import { revalidateSettings } from "@/lib/revalidate";

import type { SiteSettings } from "@prisma/client";

function formatSettingsResponse(settings: SiteSettings) {
  return {
    ...settings,
    aboutGalleryImages: parseJsonArray(settings.aboutGalleryImages),
    mapLocations: parseJsonArray(settings.mapLocations),
    trustStripItems: parseJsonArray(settings.trustStripItems),
    homepageSections: parseJsonArray(settings.homepageSections),
    featuredBundleIds: parseJsonArray(settings.featuredBundleIds),
    featuredCategoryIds: parseJsonArray(settings.featuredCategoryIds),
    featuredBrandIds: parseJsonArray(settings.featuredBrandIds),
  };
}

export async function GET() {
  const session = await auth();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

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
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    return NextResponse.json({ error: "Failed to fetch settings" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  const session = await auth();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = settingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid data", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const {
      aboutGalleryImages,
      mapLocations,
      trustStripItems,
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

    return NextResponse.json(formatSettingsResponse(settings));
  } catch {
    return NextResponse.json({ error: "Failed to update settings" }, { status: 500 });
  }
}
