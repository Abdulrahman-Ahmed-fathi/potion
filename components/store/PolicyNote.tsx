import { PAYMENT_NOTE, SHIPPING_NOTE, SHIPPING_INCLUDED_NOTE } from "@/lib/store-policy";
import { cn } from "@/lib/utils";
import { useLocale } from "next-intl";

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
  const ar = useLocale() === "ar";
  return (
    <div
      className={cn(
        "rounded-lg bg-blush/40 px-3 py-2 text-xs leading-relaxed text-black/70",
        className
      )}
    >
      <p>
        <strong className="font-semibold">{ar ? "الدفع نقدًا عند الاستلام فقط." : PAYMENT_NOTE}</strong>
      </p>
      <p>{ar ? (shippingKnown ? "تم احتساب رسوم التوصيل ضمن إجمالي طلبك." : "تُحدد رسوم التوصيل حسب المحافظة، وستظهر بوضوح قبل تأكيد الطلب.") : (shippingKnown ? SHIPPING_INCLUDED_NOTE : SHIPPING_NOTE)}</p>
    </div>
  );
}
