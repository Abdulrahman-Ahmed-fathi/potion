"use client";

import { motion } from "framer-motion";
import { useTranslations } from "next-intl";

const steps = [
  { key: "PENDING", labelKey: "placed" },
  { key: "CONFIRMED", labelKey: "confirmed" },
  { key: "PROCESSING", labelKey: "processing" },
  { key: "SHIPPED", labelKey: "shipped" },
  { key: "DELIVERED", labelKey: "delivered" },
];

const statusOrder = ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED"];

interface OrderTimelineProps {
  status?: string;
}

export function OrderTimeline({ status = "PENDING" }: OrderTimelineProps) {
  const t = useTranslations("store.orderTimeline");
  const currentIndex = status === "CANCELLED" ? -1 : statusOrder.indexOf(status);

  if (status === "CANCELLED") {
    return (
      <p className="mx-auto mt-10 max-w-lg text-center text-sm text-red-600">{t("cancelled")}</p>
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
                {t(step.labelKey)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
