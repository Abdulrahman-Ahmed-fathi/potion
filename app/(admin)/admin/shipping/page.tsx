import { requireRolePage } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { withDbRetry } from "@/lib/db-retry";
import { EGYPTIAN_GOVERNORATES } from "@/lib/validations";
import { ShippingClient, type RateRow } from "@/components/admin/shipping/ShippingClient";

export const dynamic = "force-dynamic";

export default async function AdminShippingPage() {
  await requireRolePage("OWNER");
  const rows = await withDbRetry(() => prisma.shippingRate.findMany());
  const byGov = new Map(rows.map((r) => [r.governorate, r]));

  const rates: RateRow[] = EGYPTIAN_GOVERNORATES.map((governorate) => {
    const r = byGov.get(governorate);
    return {
      governorate,
      fee: r ? r.fee : null,
      minDays: r ? r.minDays : null,
      maxDays: r ? r.maxDays : null,
      isActive: r ? r.isActive : false,
    };
  });

  return <ShippingClient initialRates={rates} />;
}
