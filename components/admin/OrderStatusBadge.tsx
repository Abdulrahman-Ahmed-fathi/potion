"use client";

import { Badge } from "@/components/ui/badge";
import type { OrderStatus } from "@/lib/validations";
import { useAdminLocale } from "@/components/admin/AdminLocaleProvider";

const variants: Record<OrderStatus, "warning" | "info" | "default" | "success" | "destructive"> = {
  PENDING: "warning",
  CONFIRMED: "info",
  PROCESSING: "default",
  SHIPPED: "default",
  DELIVERED: "success",
  CANCELLED: "destructive",
};

export function OrderStatusBadge({ status, locale = "en" }: { status: OrderStatus | string; locale?: string }) {
  const context = useAdminLocale();
  const activeLocale = locale === "en" && context.locale === "ar" ? "ar" : locale;
  const variant = variants[status as OrderStatus] || "secondary";
  const labels: Record<string, string> = { PENDING: "قيد الانتظار", CONFIRMED: "تم التأكيد", PROCESSING: "قيد التجهيز", SHIPPED: "تم الشحن", DELIVERED: "تم التسليم", CANCELLED: "ملغي" };
  return (
    <Badge variant={variant}>
      {activeLocale === "ar" ? labels[status] || status : status.charAt(0) + status.slice(1).toLowerCase()}
    </Badge>
  );
}
