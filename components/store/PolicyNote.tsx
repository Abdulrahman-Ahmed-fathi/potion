"use client";

import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";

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
  const t = useTranslations("store.policyNote");
  return (
    <div
      className={cn(
        "rounded-lg bg-blush/40 px-3 py-2 text-xs leading-relaxed text-black/70",
        className
      )}
    >
      <p>
        <strong className="font-semibold">{t("payment")}</strong>
      </p>
      <p>{shippingKnown ? t("shippingIncluded") : t("shippingByGov")}</p>
    </div>
  );
}
