import { NextRequest, NextResponse } from "next/server";
import { BRAND_SLUG } from "@/lib/brand";
import { requireAdmin } from "@/lib/admin-auth";
import { cloudinary, isCloudinaryConfigured } from "@/lib/cloudinary";
import { MAX_UPLOAD_BYTES } from "@/lib/upload-limits";

// SVG is intentionally not allowed: it can carry scripts.
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);


export async function POST(request: NextRequest) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  if (!isCloudinaryConfigured) {
    return NextResponse.json(
      { error: "UPLOAD_NOT_CONFIGURED" },
      { status: 500 }
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "UPLOAD_REQUIRED" }, { status: 400 });
    }

    if (!ALLOWED_TYPES.has(file.type)) {
      return NextResponse.json({ error: "UPLOAD_UNSUPPORTED_TYPE" }, { status: 400 });
    }

    if (file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        { error: "UPLOAD_TOO_LARGE" },
        { status: 413 }
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    if (buffer.length === 0) {
      return NextResponse.json({ error: "UPLOAD_EMPTY" }, { status: 400 });
    }

    const dataUri = `data:${file.type};base64,${buffer.toString("base64")}`;

    const result = await cloudinary.uploader.upload(dataUri, {
      folder: BRAND_SLUG,
      resource_type: "image",
      transformation: {
        width: 1600,
        crop: "limit",
        quality: "auto",
        fetch_format: "auto",
      },
    });

    return NextResponse.json({
      path: result.secure_url,
      width: result.width,
      height: result.height,
    });
  } catch (error) {
    console.error("[Uploads] Cloudinary upload failed:", error);
    return NextResponse.json({ error: "UPLOAD_FAILED" }, { status: 500 });
  }
}
