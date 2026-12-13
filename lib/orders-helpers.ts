import { z } from "zod";

export const STATUS_EMAIL_TRIGGERS = new Set([
  "CONFIRMED",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
]);

export function shouldSendStatusEmail(
  newStatus: string,
  sendStatusEmailsSetting: boolean
): boolean {
  return sendStatusEmailsSetting && STATUS_EMAIL_TRIGGERS.has(newStatus);
}

const noHtml = (val: string) => !/[<>]/.test(val);

export const courierNameSchema = z
  .string()
  .trim()
  .max(80, "Courier name must be 80 characters or fewer")
  .refine(noHtml, "Courier name cannot contain HTML")
  .optional()
  .nullable();

export const trackingNumberSchema = z
  .string()
  .trim()
  .max(100, "Tracking number must be 100 characters or fewer")
  .refine(noHtml, "Tracking number cannot contain HTML")
  .optional()
  .nullable();

/**
 * Normalizes a phone search query by stripping spaces, dashes, parentheses,
 * and +20 / 0020 / leading-20 prefixes so Egyptian phone lookups match regardless
 * of formatting.
 */
export function buildPhoneSearchVariants(raw: string): string[] {
  const compact = raw.replace(/[\s\-()]/g, "");
  if (!compact || !/^\+?\d+$/.test(compact)) return [];

  const variants = new Set<string>([compact]);
  let local = compact;
  if (local.startsWith("+20")) local = local.slice(3);
  else if (local.startsWith("0020")) local = local.slice(4);
  else if (local.startsWith("20") && local.length >= 11) local = local.slice(2);

  if (local.startsWith("0")) {
    variants.add(local);
    if (local.length > 1) variants.add(local.slice(1));
    variants.add(`+20${local.slice(1)}`);
    variants.add(`0020${local.slice(1)}`);
  } else if (local.length >= 9) {
    variants.add(local);
    variants.add(`0${local}`);
    variants.add(`+20${local}`);
    variants.add(`0020${local}`);
  }

  return [...variants].filter((v) => v.length >= 3);
}

export function computeShippingPreview(params: {
  total: number;
  discount: number;
  oldShippingFee: number | null;
  newShippingFee: number;
}) {
  const base = params.total - (params.discount || 0);
  const oldAmountDue = base + (params.oldShippingFee ?? 0);
  const newAmountDue = base + params.newShippingFee;
  return {
    oldAmountDue,
    newAmountDue,
    difference: newAmountDue - oldAmountDue,
  };
}
