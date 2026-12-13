import { prisma } from "@/lib/prisma";
import { EGYPTIAN_GOVERNORATES } from "@/lib/validations";

import type { PublicShippingRate } from "@/lib/shipping-types";
export type { PublicShippingRate };

export function roundMoney(n: number): number {
  return Math.round(n * 100) / 100;
}

/** Active rates only (uncached — wrapped with a cache in lib/data.ts). */
export async function loadActiveShippingRates(): Promise<PublicShippingRate[]> {
  const rows = await prisma.shippingRate.findMany({
    where: { isActive: true },
    select: { governorate: true, fee: true, minDays: true, maxDays: true },
  });
  const order = new Map<string, number>(EGYPTIAN_GOVERNORATES.map((g, i) => [g, i]));
  return rows
    .map((r) => ({
      governorate: r.governorate,
      fee: roundMoney(r.fee),
      minDays: r.minDays ?? null,
      maxDays: r.maxDays ?? null,
    }))
    .sort((a, b) => (order.get(a.governorate) ?? 99) - (order.get(b.governorate) ?? 99));
}

/**
 * The authoritative fee for an order (always read fresh from the database —
 * never cached, never taken from the client).
 * `null` = no active rate for this governorate (the seller confirms it later).
 */
export async function resolveShippingFee(governorate: string): Promise<number | null> {
  const row = await prisma.shippingRate.findUnique({
    where: { governorate },
    select: { fee: true, isActive: true },
  });
  return row && row.isActive ? roundMoney(row.fee) : null;
}
