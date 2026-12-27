import { NextResponse } from "next/server";
import { getFeaturedProducts } from "@/lib/data";

export async function GET() {
  try {
    const products = await getFeaturedProducts(6);
    return NextResponse.json(products);
  } catch {
    return NextResponse.json(
      { error: "FEATURED_PRODUCTS_FETCH_FAILED" },
      { status: 500 }
    );
  }
}
