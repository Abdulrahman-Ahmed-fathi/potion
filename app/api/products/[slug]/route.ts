import { NextRequest, NextResponse } from "next/server";
import { getProductBySlug } from "@/lib/data";
import { isBundleWithinWindow } from "@/lib/bundle";

export async function GET(
  _request: NextRequest,
  { params }: { params: { slug: string } }
) {
  try {
    const product = await getProductBySlug(params.slug);
    if (!product || !product.isActive || (product.type === "BUNDLE" && !isBundleWithinWindow(product))) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }
    return NextResponse.json(product);
  } catch {
    return NextResponse.json(
      { error: "Failed to fetch product" },
      { status: 500 }
    );
  }
}
