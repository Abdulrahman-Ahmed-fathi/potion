"use client";

import { CreditCard, DollarSign, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatPrice } from "@/lib/utils";
import { formatStoreDateTime } from "@/lib/time";
import { computeShippingPreview } from "@/lib/orders-helpers";
import type { OrderDetail } from "./types";
import { useAdminLocale } from "@/components/admin/AdminLocaleProvider";

interface OrderFinancialsCardProps {
  order: OrderDetail;
  isEditingFee: boolean;
  setIsEditingFee: (v: boolean) => void;
  feeInput: string;
  setFeeInput: (v: string) => void;
  savingFee: boolean;
  actionLoading: boolean;
  onSaveFee: (fee?: number | null) => void;
  onOpenPaymentDialog: () => void;
}

export function OrderFinancialsCard({
  order,
  isEditingFee,
  setIsEditingFee,
  feeInput,
  setFeeInput,
  savingFee,
  actionLoading,
  onSaveFee,
  onOpenPaymentDialog,
}: OrderFinancialsCardProps) {
  const { t } = useAdminLocale();
  const parsedInput = feeInput.trim() === "" ? null : Number(feeInput);
  const hasValidPreview =
    isEditingFee && parsedInput !== null && Number.isFinite(parsedInput) && parsedInput >= 0;
  const preview = hasValidPreview
    ? computeShippingPreview({
        total: order.total,
        discount: order.discount,
        oldShippingFee: order.shippingFee,
        newShippingFee: parsedInput,
      })
    : null;

  return (
    <div className="rounded-2xl border border-line bg-surface p-6 shadow-luxury-sm space-y-4">
      <h3 className="font-sans text-base font-semibold text-primary flex items-center gap-2">
        <CreditCard className="h-5 w-5" />
        Financial Breakdown (Cash on Delivery)
      </h3>

      <div className="space-y-2.5 text-sm">
        <div className="flex justify-between text-muted">
          <span>{t("admin.crud.productsSubtotal")}</span>
          <span className="font-medium text-ink">{formatPrice(order.subtotal)}</span>
        </div>

        {order.discount > 0 && (
          <div className="flex justify-between text-green-700">
            <span>{t("admin.crud.discountLabel")}</span>
            <span>-{formatPrice(order.discount)}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line/60 pt-2.5">
          <div className="flex items-center gap-2">
            <span className="text-muted">{t("admin.crud.deliveryFeeLabel")}</span>
            {order.shippingFeeMissing ? (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                Unset
              </span>
            ) : null}
          </div>

          <div className="flex items-center gap-2">
            {isEditingFee ? (
              <div className="flex items-center gap-1.5">
                <Input
                  type="number"
                  step="0.01"
                  value={feeInput}
                  onChange={(e) => setFeeInput(e.target.value)}
                  placeholder={t("admin.ui.placeholders.egp")}
                  className="w-24 h-8 text-end rounded-lg text-xs"
                />
                <Button
                  size="sm"
                  onClick={() => onSaveFee()}
                  disabled={savingFee}
                  className="h-8 px-2.5 text-xs bg-primary text-white hover:bg-primary-hover rounded-lg"
                >
                  Save
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setIsEditingFee(false)}
                  className="h-8 px-2 text-xs rounded-lg"
                >
                  Cancel
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <span className="font-medium text-ink">
                  {order.shippingFee !== null ? formatPrice(order.shippingFee) : "—"}
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setIsEditingFee(true)}
                  className="h-6 px-2 text-[11px] rounded-md border-line"
                >
                  Edit
                </Button>
              </div>
            )}
          </div>
        </div>

        {preview && (
          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs space-y-1">
            <div className="flex justify-between text-muted">
              <span>Old amount due:</span>
              <span>{formatPrice(preview.oldAmountDue)}</span>
            </div>
            <div className="flex justify-between font-semibold text-ink">
              <span>New amount due:</span>
              <span>{formatPrice(preview.newAmountDue)}</span>
            </div>
            <div className="flex justify-between font-bold text-primary border-t border-amber-200/80 pt-1">
              <span>Difference:</span>
              <span>
                {preview.difference >= 0 ? "+" : ""}
                {formatPrice(preview.difference)}
              </span>
            </div>
          </div>
        )}

        <div className="flex justify-between items-baseline border-t-2 border-line pt-3 text-base md:text-lg font-bold">
          <span className="text-ink">{t("admin.crud.totalCashDue")}</span>
          <span className="text-primary text-xl font-extrabold">{formatPrice(order.amountDue)}</span>
        </div>
      </div>

      <div className="rounded-xl bg-canvas p-4 border border-line flex flex-wrap items-center justify-between gap-3 mt-4">
        <div>
          <p className="font-semibold text-xs text-ink uppercase tracking-wider">
            Payment Collection (COD)
          </p>
          <p className="text-xs text-muted mt-0.5">
            {order.paymentStatus === "COLLECTED"
              ? `Collected ${order.paymentCollectedAt ? `on ${formatStoreDateTime(order.paymentCollectedAt)}` : ""}`
              : "Not recorded yet. Mark collected after courier settles payment."}
          </p>
        </div>

        {order.paymentStatus !== "COLLECTED" ? (
          <Button
            size="sm"
            onClick={onOpenPaymentDialog}
            disabled={actionLoading}
            className="bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold"
          >
            <DollarSign className="h-4 w-4 me-1" />
            Mark Payment Collected
          </Button>
        ) : (
          <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-800 bg-emerald-100 px-2.5 py-1 rounded-full">
            <Check className="h-3.5 w-3.5" /> Collected
          </span>
        )}
      </div>
    </div>
  );
}
