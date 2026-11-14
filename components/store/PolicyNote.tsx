import { PAYMENT_NOTE, SHIPPING_NOTE, SHIPPING_INCLUDED_NOTE } from "@/lib/store-policy";
import { cn } from "@/lib/utils";

/**
 * Tells the customer, wherever a price is shown, that payment is cash on
 * delivery and how the delivery fee works. At checkout, once the fee of the
 * chosen governorate is part of the total, `shippingKnown` swaps the generic
 * delivery note for a confirmation.
 */
export function PolicyNote({
  className,
  shippingKnown = false,
}: {
  className?: string;
  shippingKnown?: boolean;
}) {
  return (
    <div
      className={cn(
        "rounded-lg bg-cream-dark/40 px-3 py-2 text-xs leading-relaxed text-black/70",
        className
      )}
    >
      <p>
        <strong className="font-semibold">{PAYMENT_NOTE}</strong>
      </p>
      <p>{shippingKnown ? SHIPPING_INCLUDED_NOTE : SHIPPING_NOTE}</p>
    </div>
  );
}
