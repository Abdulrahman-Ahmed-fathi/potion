"use client";

import Link from "next/link";
import {
  Copy,
  Check,
  Phone,
  AlertTriangle,
  CheckCircle2,
  RotateCcw,
  DollarSign,
  Printer,
} from "lucide-react";
import { PageHeader } from "@/components/admin/PageHeader";
import { OrderStatusBadge } from "@/components/admin/OrderStatusBadge";
import { Button } from "@/components/ui/button";
import { cn, formatPrice } from "@/lib/utils";
import { formatStoreDateTime, formatRelativeTime } from "@/lib/time";
import type { OrderStatus } from "@/lib/order-transitions";
import type { OrderDetail } from "./types";
import { useAdminLocale } from "@/components/admin/AdminLocaleProvider";

const STEPPER_STAGES: Array<{ key: OrderStatus; label: string }> = [
  { key: "PENDING", label: "Placed" },
  { key: "CONFIRMED", label: "Confirmed" },
  { key: "PROCESSING", label: "Processing" },
  { key: "SHIPPED", label: "Shipped" },
  { key: "DELIVERED", label: "Delivered" },
];

interface OrderHeaderCardProps {
  order: OrderDetail;
  nextStatus: OrderStatus | null;
  isWaitingTooLong: boolean;
  copiedNumber: boolean;
  actionLoading: boolean;
  savingFee: boolean;
  enableDeliverySheet: boolean;
  onCopyNumber: () => void;
  onPrimaryAction: (next: OrderStatus) => void;
  onOpenCancel: () => void;
  onReopen: () => void;
  onSaveSuggestedFee: (fee: number) => void;
}

export function OrderHeaderCard({
  order,
  nextStatus,
  isWaitingTooLong,
  copiedNumber,
  actionLoading,
  savingFee,
  enableDeliverySheet,
  onCopyNumber,
  onPrimaryAction,
  onOpenCancel,
  onReopen,
  onSaveSuggestedFee,
}: OrderHeaderCardProps) {
  const { t } = useAdminLocale();
  return (
    <>
      <PageHeader
        title={`${t("admin.orders.title")} #${order.orderNumber}`}
        description={t("admin.orders.placedAt", {
          when: `${formatStoreDateTime(order.createdAt)} (${formatRelativeTime(order.createdAt)})`,
        })}
        breadcrumbs={[
          { label: t("admin.nav.dashboard"), href: "/admin" },
          { label: t("admin.nav.orders"), href: "/admin/orders" },
          { label: order.orderNumber },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={onCopyNumber}
              className="rounded-xl border-line"
            >
              {copiedNumber ? (
                <Check className="h-4 w-4 text-green-600 me-1.5" />
              ) : (
                <Copy className="h-4 w-4 me-1.5" />
              )}
              Copy #
            </Button>

            {enableDeliverySheet && (
              <Button variant="outline" size="sm" asChild className="rounded-xl border-line">
                <Link href={`/admin/orders/${order.id}/slip`} target="_blank">
                  <Printer className="h-4 w-4 me-1.5" />
                  Delivery Sheet
                </Link>
              </Button>
            )}

            {nextStatus && (
              <Button
                size="sm"
                onClick={() => onPrimaryAction(nextStatus)}
                disabled={actionLoading}
                className="rounded-xl bg-primary text-white hover:bg-primary-hover shadow-luxury-sm"
              >
                Mark as {nextStatus}
              </Button>
            )}

            {order.status !== "CANCELLED" && order.status !== "DELIVERED" && (
              <Button
                variant="outline"
                size="sm"
                onClick={onOpenCancel}
                className="rounded-xl border-line text-red-600 hover:bg-red-50"
              >
                Cancel Order
              </Button>
            )}

            {order.status === "CANCELLED" && (
              <Button
                size="sm"
                variant="outline"
                onClick={onReopen}
                disabled={actionLoading}
                className="rounded-xl border-line text-green-700 hover:bg-green-50"
              >
                <RotateCcw className="h-4 w-4 me-1.5" />
                Reopen Order
              </Button>
            )}
          </div>
        }
      />

      <div className="flex flex-wrap items-center gap-3">
        <OrderStatusBadge status={order.status} />

        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold",
            order.confirmationStatus === "CONFIRMED"
              ? "bg-green-100 text-green-800"
              : order.confirmationStatus === "NO_ANSWER"
              ? "bg-amber-100 text-amber-800"
              : "bg-blush text-primary"
          )}
        >
          {order.confirmationStatus === "CONFIRMED" ? (
            <CheckCircle2 className="h-3.5 w-3.5" />
          ) : (
            <Phone className="h-3.5 w-3.5" />
          )}
          {order.confirmationStatus === "CONFIRMED"
            ? "Confirmed"
            : order.confirmationStatus === "NO_ANSWER"
            ? "No Answer"
            : "Needs Call"}
        </span>

        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold",
            order.paymentStatus === "COLLECTED"
              ? "bg-green-100 text-green-800"
              : "bg-canvas border border-line text-muted"
          )}
        >
          <DollarSign className="h-3.5 w-3.5" />
          {order.paymentStatus === "COLLECTED"
            ? `Collected (${formatPrice(order.paymentCollectedAmount || order.amountDue)})`
            : "COD Pending"}
        </span>
      </div>

      {(order.shippingFeeMissing || isWaitingTooLong || order.previousOrdersCount > 0) && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 space-y-2 text-sm text-amber-900">
          <div className="flex items-center gap-2 font-semibold">
            <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0" />
            <span>Order Attention Items:</span>
          </div>
          <ul className="list-disc ps-7 space-y-1 text-xs md:text-sm">
            {order.shippingFeeMissing && (
              <li className="flex flex-wrap items-center gap-2">
                <span>{t("admin.crud.deliveryFeeNotRecorded")}</span>
                {order.suggestedShippingFee !== null && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onSaveSuggestedFee(order.suggestedShippingFee!)}
                    disabled={savingFee}
                    className="h-6 px-2 text-xs rounded-lg border-amber-400 bg-surface hover:bg-amber-100"
                  >
                    Set to {formatPrice(order.suggestedShippingFee)} (Governorate rate)
                  </Button>
                )}
              </li>
            )}
            {isWaitingTooLong && (
              <li>
                This order was placed over 30 minutes ago and has not yet been confirmed with the customer.
              </li>
            )}
            {order.previousOrdersCount > 0 && (
              <li>
                Repeat customer: this phone number has {order.previousOrdersCount} other order(s) on file.
              </li>
            )}
          </ul>
        </div>
      )}

      {order.status !== "CANCELLED" ? (
        <div className="rounded-2xl border border-line bg-surface p-6 shadow-luxury-sm">
          <div className="flex items-center justify-between">
            {STEPPER_STAGES.map((stage, idx) => {
              const currentIdx = STEPPER_STAGES.findIndex((s) => s.key === order.status);
              const isPast = idx <= currentIdx;
              const isCurrent = stage.key === order.status;

              return (
                <div key={stage.key} className="flex-1 flex flex-col items-center relative">
                  {idx > 0 && (
                    <div
                      // rtl-allow: stepper bar spans from previous stage center
                      className={cn(
                        "absolute top-4 -start-1/2 w-full h-1 -z-0",
                        idx <= currentIdx ? "bg-primary" : "bg-line/60"
                      )}
                    />
                  )}
                  <div
                    className={cn(
                      "z-10 flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold transition-colors",
                      isCurrent
                        ? "bg-primary text-white ring-4 ring-primary/20"
                        : isPast
                        ? "bg-primary text-white"
                        : "bg-surface border-2 border-line text-muted"
                    )}
                  >
                    {isPast ? <Check className="h-4 w-4" /> : idx + 1}
                  </div>
                  <span
                    className={cn(
                      "mt-2 text-xs font-medium text-center",
                      isCurrent ? "font-bold text-primary" : isPast ? "text-ink" : "text-muted"
                    )}
                  >
                    {stage.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-center text-red-800 text-sm font-semibold">
          This order has been cancelled and returned to inventory.
        </div>
      )}
    </>
  );
}
