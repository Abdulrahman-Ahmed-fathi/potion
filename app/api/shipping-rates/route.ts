import { NextResponse } from "next/server";
import { getShippingRates } from "@/lib/data";

export const dynamic = "force-dynamic";

// Public: feeds the governorate dropdown at checkout. Cached; refreshed the
// moment the admin saves new prices (revalidateShipping).
export async function GET() {
  try {
    const rates = await getShippingRates();
    return NextResponse.json(rates, {
      headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" },
    });
  } catch (error) {
    console.error("Failed to load shipping rates:", error);
    // Checkout still works: the fee is then confirmed after the order.
    return NextResponse.json([], { status: 200 });
  }
}
