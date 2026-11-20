import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { withDbRetry, is503Error } from "@/lib/db-retry";
import { shippingRatesSchema, EGYPTIAN_GOVERNORATES } from "@/lib/validations";
import { revalidateShipping } from "@/lib/revalidate";
import { roundMoney } from "@/lib/shipping";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const rows = await withDbRetry(() => prisma.shippingRate.findMany());
    const byGov = new Map(rows.map((r) => [r.governorate, r]));
    // Always all governorates, in a fixed order, so the admin sees the full list.
    return NextResponse.json(
      EGYPTIAN_GOVERNORATES.map((governorate) => {
        const r = byGov.get(governorate);
        return {
          governorate,
          fee: r ? r.fee : null,
          isActive: r ? r.isActive : false,
        };
      })
    );
  } catch (error) {
    if (is503Error(error)) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    console.error("Failed to load shipping rates:", error);
    return NextResponse.json({ error: "Failed to load shipping rates" }, { status: 500 });
  }
}

// Saves the whole table in one atomic step.
export async function PUT(request: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const parsed = shippingRatesSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid shipping data", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const seen = new Set<string>();
  for (const r of parsed.data.rates) {
    if (seen.has(r.governorate)) {
      return NextResponse.json({ error: `Duplicate governorate: ${r.governorate}` }, { status: 400 });
    }
    seen.add(r.governorate);
  }

  try {
    const ops = parsed.data.rates.map((r) =>
      r.fee === null
        ? prisma.shippingRate.deleteMany({ where: { governorate: r.governorate } })
        : prisma.shippingRate.upsert({
            where: { governorate: r.governorate },
            update: { fee: roundMoney(r.fee), isActive: r.isActive },
            create: { governorate: r.governorate, fee: roundMoney(r.fee), isActive: r.isActive },
          })
    );
    await prisma.$transaction(ops);
    revalidateShipping();
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to save shipping rates:", error);
    return NextResponse.json({ error: "Failed to save shipping rates" }, { status: 500 });
  }
}
