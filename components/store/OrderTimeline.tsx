"use client";

import { motion } from "framer-motion";
import { useLocale } from "next-intl";

const steps = [
  { key: "PENDING", label: "Placed" },
  { key: "CONFIRMED", label: "Confirmed" },
  { key: "PROCESSING", label: "Processing" },
  { key: "SHIPPED", label: "Shipped" },
  { key: "DELIVERED", label: "Delivered" },
];

const statusOrder = ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED"];

interface OrderTimelineProps {
  status?: string;
}

export function OrderTimeline({ status = "PENDING" }: OrderTimelineProps) {
  const locale = useLocale();
  const ar = locale === "ar";
  const currentIndex = status === "CANCELLED" ? -1 : statusOrder.indexOf(status);

  if (status === "CANCELLED") {
    return (
      <p className="mx-auto mt-10 max-w-lg text-center text-sm text-red-600">{ar ? "تم إلغاء الطلب" : "Cancelled"}</p>
    );
  }

  return (
    <div className="mx-auto mt-10 max-w-lg">
      <div className="flex items-center justify-between">
        {steps.map((step, i) => {
          const isActive = i <= currentIndex;
          const isCurrent = step.key === status;
          return (
            <div key={step.key} className="flex flex-1 flex-col items-center">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: i * 0.15 }}
                className={`flex h-8 w-8 items-center justify-center rounded-full text-xs ${
                  isCurrent
                    ? "bg-primary text-white ring-4 ring-brown/20"
                    : isActive
                    ? "bg-primary text-white"
                    : "bg-blush text-muted"
                }`}
              >
                {i + 1}
              </motion.div>
              <span className={`mt-2 text-xs ${isActive ? "text-primary" : "text-muted"}`}>
                {ar ? ({ Placed: "تم الاستلام", Confirmed: "تم التأكيد", Processing: "قيد التجهيز", Shipped: "تم الشحن", Delivered: "تم التسليم" } as Record<string, string>)[step.label] : step.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
