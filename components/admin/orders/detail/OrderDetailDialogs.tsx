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
  return (
    <>
      <Dialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
        <DialogContent className="rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-red-700 flex items-center gap-2">
              <AlertTriangle className="h-5 w-5" />
              Cancel Order #{orderNumber}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2 text-sm text-ink">
            <p>Are you sure you want to cancel this order?</p>
            <p className="text-xs text-muted">
              • All reserved inventory will be automatically restored to stock.
              <br />
              • The customer order will be marked CANCELLED.
            </p>
          </div>
          <div className="flex justify-end gap-2 mt-4">
            <Button variant="ghost" onClick={() => setCancelDialogOpen(false)}>
              Back
            </Button>
            <Button
              onClick={onConfirmCancel}
              disabled={actionLoading}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              Confirm Cancellation
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={paymentDialogOpen} onOpenChange={setPaymentDialogOpen}>
        <DialogContent className="rounded-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-ink">
              <DollarSign className="h-5 w-5 text-emerald-700" />
              Record Cash Collected
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <p className="text-sm text-muted">
              Confirm the cash amount collected from the courier or customer:
            </p>
            <div>
              <label className="text-xs font-semibold text-muted mb-1 block">Amount in EGP</label>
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
              Confirm Collected
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={shipDialogOpen} onOpenChange={setShipDialogOpen}>
        <DialogContent className="rounded-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-ink">
              <Truck className="h-5 w-5 text-primary" />
              Mark Order #{orderNumber} as Shipped
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <p className="text-xs text-muted">
              Optionally enter courier and tracking details. They will appear on the tracking page and shipped email.
            </p>
            <div className="space-y-1.5">
              <Label htmlFor="courier-name">Courier Name (optional)</Label>
              <Input
                id="courier-name"
                value={courierName}
                onChange={(e) => setCourierName(e.target.value)}
                maxLength={80}
                placeholder="e.g. Bosta, Aramex"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="tracking-number">Tracking Number (optional)</Label>
              <Input
                id="tracking-number"
                value={trackingNumber}
                onChange={(e) => setTrackingNumber(e.target.value)}
                maxLength={100}
                dir="ltr"
                placeholder="e.g. TRK-123456"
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
              Mark as Shipped
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
