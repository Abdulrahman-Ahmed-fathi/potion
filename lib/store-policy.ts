/**
 * Store-wide commercial rules, in one place so the storefront, emails and
 * admin screens always say the same thing.
 *
 *  - Payment is cash on delivery only.
 *  - Shipping is never free. Its price is set per governorate in the admin
 *    (Shipping section) and added to the amount due at checkout. Where no price
 *    is set for a governorate, the seller confirms it after the order.
 */

export const PAYMENT_NOTE = "Payment is cash on delivery.";

export const SHIPPING_NOTE =
  "Delivery fee depends on your governorate and is added at checkout. If it isn't listed for your area, we'll confirm it after you order.";

/** Shown once the fee for the chosen governorate is part of the total. */
export const SHIPPING_INCLUDED_NOTE = "Delivery fee for your governorate is included in the total.";

/** One-line version for tight spaces (drawer, summaries). */
export const CHECKOUT_NOTE_SHORT =
  "Cash on delivery. Delivery fee is added at checkout by governorate.";

export const SHIPPING_PENDING_LABEL = "To be confirmed";

interface OrderAmounts {
  total: number;
  shippingFee?: number | null;
}

/** What the customer pays the courier: goods total + delivery fee (if set). */
export function amountDue(order: OrderAmounts): number {
  return order.total + (order.shippingFee ?? 0);
}

export function hasShippingFee(order: OrderAmounts): boolean {
  return order.shippingFee !== null && order.shippingFee !== undefined;
}
