"use client";

import { Phone, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatStoreDateTime } from "@/lib/time";
import type { OrderDetail } from "./types";
import { useAdminLocale } from "@/components/admin/AdminLocaleProvider";

interface OrderConfirmationCardProps {
  order: OrderDetail;
  actionLoading: boolean;
  onConfirmOrder: () => void;
  onLogContact: (result: "ANSWERED" | "NO_ANSWER" | "BUSY" | "WRONG_NUMBER") => void;
}

export function OrderConfirmationCard({
  order,
  actionLoading,
  onConfirmOrder,
  onLogContact,
}: OrderConfirmationCardProps) {
  const { t } = useAdminLocale();
  return (
    <div className="rounded-2xl border border-line bg-surface p-6 shadow-luxury-sm space-y-4">
      <h3 className="font-sans text-base font-semibold text-primary flex items-center gap-2">
        <Phone className="h-5 w-5" />
        {t("admin.nav.phoneConfirmation")}
      </h3>

      <div className="space-y-3">
        {order.confirmationStatus !== "CONFIRMED" ? (
          <>
            <Button
              onClick={onConfirmOrder}
              disabled={actionLoading}
              className="w-full bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl font-bold py-2.5 shadow-luxury-sm"
            >
              <CheckCircle2 className="h-4 w-4 me-2" />
              Confirm with Customer
            </Button>

            <p className="text-muted text-center text-caption">
              Log an unsuccessful phone call attempt:
            </p>
            <div className="grid grid-cols-3 gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => onLogContact("NO_ANSWER")}
                disabled={actionLoading}
                className="rounded-lg border-line text-xs"
              >
                No Answer
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => onLogContact("BUSY")}
                disabled={actionLoading}
                className="rounded-lg border-line text-xs"
              >
                Busy
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => onLogContact("WRONG_NUMBER")}
                disabled={actionLoading}
                className="rounded-lg border-line text-xs"
              >
                Wrong #
              </Button>
            </div>
          </>
        ) : (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-center space-y-1">
            <CheckCircle2 className="mx-auto h-6 w-6 text-emerald-700" />
            <p className="text-sm font-bold text-emerald-800">{t("admin.crud.orderConfirmedPhone")}</p>
            {order.confirmedAt && (
              <p className="text-xs text-emerald-600">
                On {formatStoreDateTime(order.confirmedAt)}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
