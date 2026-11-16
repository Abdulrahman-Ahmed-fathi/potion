/**
 * Shared order status transition rules.
 * Used by the status API route and admin UI to enforce consistent transitions.
 */

export type OrderStatus =
  | "PENDING"
  | "CONFIRMED"
  | "PROCESSING"
  | "SHIPPED"
  | "DELIVERED"
  | "CANCELLED";

/**
 * Map of allowed transitions: from status → set of allowed next statuses.
 * CANCELLED → PENDING is handled separately (requires stock check).
 */
export const ALLOWED_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["PROCESSING", "SHIPPED", "CANCELLED"],
  PROCESSING: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED", "CANCELLED"],
  DELIVERED: [], // final
  CANCELLED: ["PENDING"], // only if stock available — enforced at API level
};

/**
 * Returns true when moving from `from` to `to` is a valid transition.
 */
export function isValidTransition(from: OrderStatus, to: OrderStatus): boolean {
  return ALLOWED_TRANSITIONS[from]?.includes(to) ?? false;
}

/**
 * Returns true when this target status requires payment to be marked collected
 * in the same action.
 */
export function requiresPaymentCollection(to: OrderStatus): boolean {
  return to === "DELIVERED";
}

/**
 * Human-readable label for each status.
 */
export const STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING: "Pending",
  CONFIRMED: "Confirmed",
  PROCESSING: "Processing",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};

/**
 * Returns the "primary next step" status for a given status (for the action button).
 */
export function primaryNextStatus(status: OrderStatus): OrderStatus | null {
  const map: Partial<Record<OrderStatus, OrderStatus>> = {
    PENDING: "CONFIRMED",
    CONFIRMED: "PROCESSING",
    PROCESSING: "SHIPPED",
    SHIPPED: "DELIVERED",
  };
  return map[status] ?? null;
}
