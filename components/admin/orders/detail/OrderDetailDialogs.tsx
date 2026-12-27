"use client";

import { AlertTriangle, DollarSign, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAdminLocale } from "@/components/admin/AdminLocaleProvider";

interface OrderDetailDialogsProps {
  orderNumber: string;
  actionLoading: boolean;
  cancelDialogOpen: boolean;
  setCancelDialogOpen: (v: boolean) => void;
  onConfirmCancel: () => void;
  paymentDialogOpen: boolean;
  setPaymentDialogOpen: (v: boolean) => void;
  customPaymentAmount: string;
  setCustomPaymentAmount: (v: string) => void;
  onConfirmPayment: () => void;
  shipDialogOpen: boolean;
  setShipDialogOpen: (v: boolean) => void;
  courierName: string;
  setCourierName: (v: string) => void;
  trackingNumber: string;
  setTrackingNumber: (v: string) => void;
  onConfirmShip: () => void;
}

export function OrderDetailDialogs({
  orderNumber,
  actionLoading,
  cancelDialogOpen,
  setCancelDialogOpen,
  onConfirmCancel,
  paymentDialogOpen,
  setPaymentDialogOpen,
  customPaymentAmount,
  setCustomPaymentAmount,
  onConfirmPayment,
  shipDialogOpen,
  setShipDialogOpen,
  courierName,
  setCourierName,
  trackingNumber,
  setTrackingNumber,
  onConfirmShip,
}: OrderDetailDialogsProps) {
  const { t } = useAdminLocale();
  return (
    <>
      <Dialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
        <DialogContent className="rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-red-700 flex items-center gap-2">
              <AlertTriangle className="h-5 w-5" />
              {t("admin.crud.cancelOrderTitle", { orderNumber })}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2 text-sm text-ink">
            <p>{t("admin.crud.cancelOrderQuestion")}</p>
            <p className="text-xs text-muted">
              • All reserved inventory will be automatically restored to stock.
              <br />
              • The customer order will be marked CANCELLED.
            </p>
          </div>
          <div className="flex justify-end gap-2 mt-4">
            <Button variant="ghost" onClick={() => setCancelDialogOpen(false)}>
              {t("admin.crud.back")}
            </Button>
            <Button
              onClick={onConfirmCancel}
              disabled={actionLoading}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              {t("admin.crud.confirmCancellation")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={paymentDialogOpen} onOpenChange={setPaymentDialogOpen}>
        <DialogContent className="rounded-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-ink">
              <DollarSign className="h-5 w-5 text-emerald-700" />
              {t("admin.crud.recordCash")}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <p className="text-sm text-muted">
              {t("admin.crud.amountCollectedPrompt")}
            </p>
            <div>
              <label className="text-xs font-semibold text-muted mb-1 block">{t("admin.crud.amountInEgp")}</label>
              <Input
                type="number"
                step="0.01"
                value={customPaymentAmount}
                onChange={(e) => setCustomPaymentAmount(e.target.value)}
                className="rounded-xl border-line"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 mt-4">
            <Button variant="ghost" onClick={() => setPaymentDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={onConfirmPayment}
              disabled={actionLoading}
              className="bg-primary text-white hover:bg-primary-hover"
            >
              {t("admin.crud.confirmCollected")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={shipDialogOpen} onOpenChange={setShipDialogOpen}>
        <DialogContent className="rounded-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-ink">
              <Truck className="h-5 w-5 text-primary" />
              {t("admin.crud.shipOrderTitle", { orderNumber })}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <p className="text-xs text-muted">
              {t("admin.crud.shipPrompt")}
            </p>
            <div className="space-y-1.5">
              <Label htmlFor="courier-name">{t("admin.crud.courierName")}</Label>
              <Input
                id="courier-name"
                value={courierName}
                onChange={(e) => setCourierName(e.target.value)}
                maxLength={80}
                placeholder={t("admin.ui.placeholders.courierName")}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="tracking-number">{t("admin.crud.trackingNumber")}</Label>
              <Input
                id="tracking-number"
                value={trackingNumber}
                onChange={(e) => setTrackingNumber(e.target.value)}
                maxLength={100}
                dir="ltr"
                placeholder={t("admin.ui.placeholders.trackingNumber")}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 mt-4">
            <Button variant="ghost" onClick={() => setShipDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={onConfirmShip}
              disabled={actionLoading}
              className="bg-primary text-white hover:bg-primary-hover"
            >
              {t("admin.crud.markShipped")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
