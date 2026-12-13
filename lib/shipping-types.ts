/** Shipping fee and estimated delivery range for one governorate (client-safe). */
export interface PublicShippingRate {
  governorate: string;
  fee: number;
  minDays?: number | null;
  maxDays?: number | null;
}

export function formatDeliveryRange(
  minDays?: number | null,
  maxDays?: number | null
): string | null {
  const hasMin = typeof minDays === "number" && Number.isFinite(minDays) && minDays > 0;
  const hasMax = typeof maxDays === "number" && Number.isFinite(maxDays) && maxDays > 0;
  if (hasMin && hasMax) {
    if (minDays === maxDays) {
      return `Delivery in ${minDays} day${minDays === 1 ? "" : "s"}`;
    }
    return `Delivery in ${minDays}-${maxDays} days`;
  }
  if (hasMin) return `Delivery from ${minDays} day${minDays === 1 ? "" : "s"}`;
  if (hasMax) return `Delivery within ${maxDays} day${maxDays === 1 ? "" : "s"}`;
  return null;
}
