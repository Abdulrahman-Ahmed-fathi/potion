"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { isWaitingConfirmationTooLong } from "@/lib/time";
import { buildWhatsAppOrderLink } from "@/lib/whatsapp-message";
import { primaryNextStatus, type OrderStatus } from "@/lib/order-transitions";
import { OrderHeaderCard } from "./detail/OrderHeaderCard";
import { OrderItemsCard } from "./detail/OrderItemsCard";
import { OrderFinancialsCard } from "./detail/OrderFinancialsCard";
import { OrderTimelineCard } from "./detail/OrderTimelineCard";
import { OrderCustomerCard } from "./detail/OrderCustomerCard";
import { OrderConfirmationCard } from "./detail/OrderConfirmationCard";
import { OrderNotesCard } from "./detail/OrderNotesCard";
import { OrderDetailDialogs } from "./detail/OrderDetailDialogs";
import type { OrderDetail } from "./detail/types";
import { useAdminLocale } from "@/components/admin/AdminLocaleProvider";

export type { OrderDetail, OrderDetailItem, OrderEvent } from "./detail/types";

export function OrderDetailClient({
  initialOrder,
  enableDeliverySheet = false,
}: {
  initialOrder: OrderDetail;
  enableDeliverySheet?: boolean;
}) {
  const router = useRouter();
  const { t } = useAdminLocale();
  const orderId = initialOrder.id;

  const [order, setOrder] = useState<OrderDetail>(initialOrder);
  const [feeInput, setFeeInput] = useState(
    initialOrder.shippingFee !== null ? String(initialOrder.shippingFee) : ""
  );
  const [isEditingFee, setIsEditingFee] = useState(false);
  const [savingFee, setSavingFee] = useState(false);

  const [noteText, setNoteText] = useState("");
  const [savingNote, setSavingNote] = useState(false);

  const [actionLoading, setActionLoading] = useState(false);
  const [copiedNumber, setCopiedNumber] = useState(false);
  const [copiedAddress, setCopiedAddress] = useState(false);

  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [paymentDialogOpen, setPaymentDialogOpen] = useState(false);
  const [customPaymentAmount, setCustomPaymentAmount] = useState(String(initialOrder.amountDue));

  const [shipDialogOpen, setShipDialogOpen] = useState(false);
  const [courierName, setCourierName] = useState(initialOrder.courierName || "");
  const [trackingNumber, setTrackingNumber] = useState(initialOrder.trackingNumber || "");

  const loadOrder = async () => {
    try {
      const res = await fetch(`/api/admin/orders/${orderId}`);
      if (!res.ok) return;
      const data: OrderDetail = await res.json();
      setOrder(data);
      setFeeInput(data.shippingFee !== null ? String(data.shippingFee) : "");
    } catch {
      // keep existing order state
    }
  };

  const handleCopy = (text: string, type: "number" | "address") => {
    navigator.clipboard.writeText(text);
    if (type === "number") {
      setCopiedNumber(true);
      toast.success(t("admin.toasts.orderCopied"));
      setTimeout(() => setCopiedNumber(false), 2000);
    } else {
      setCopiedAddress(true);
      toast.success(t("admin.toasts.addressCopied"));
      setTimeout(() => setCopiedAddress(false), 2000);
    }
  };

  const updateStatus = async (
    nextStatus: OrderStatus,
    shippingMeta?: { courierName?: string; trackingNumber?: string }
  ) => {
    setActionLoading(true);
    try {
      const res = await fetch(`/api/admin/orders/${orderId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: nextStatus,
          ...(shippingMeta?.courierName?.trim()
            ? { courierName: shippingMeta.courierName.trim() }
            : {}),
          ...(shippingMeta?.trackingNumber?.trim()
            ? { trackingNumber: shippingMeta.trackingNumber.trim() }
            : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to update status");
      }
      toast.success(t("admin.toasts.orderStatusChanged", { status: nextStatus }));
      setCancelDialogOpen(false);
      setShipDialogOpen(false);
      loadOrder();
      router.refresh();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : t("admin.toasts.updateFailed"));
    } finally {
      setActionLoading(false);
    }
  };

  const handlePrimaryAction = (nextStatus: OrderStatus) => {
    if (nextStatus === "SHIPPED") {
      setShipDialogOpen(true);
      return;
    }
    void updateStatus(nextStatus);
  };

  const handleSaveFee = async (feeToSave?: number | null) => {
    setSavingFee(true);
    try {
      const val =
        feeToSave !== undefined
          ? feeToSave
          : feeInput.trim() === ""
            ? null
            : Number(feeInput);
      const res = await fetch(`/api/admin/orders/${orderId}/shipping`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ shippingFee: val }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to save delivery fee");
      }
      toast.success(t("admin.toasts.deliveryFeeUpdated"));
      setIsEditingFee(false);
      loadOrder();
      router.refresh();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : t("admin.toasts.feeUpdateFailed"));
    } finally {
      setSavingFee(false);
    }
  };

  const handleConfirmOrder = async () => {
    setActionLoading(true);
    try {
      const res = await fetch(`/api/admin/orders/${orderId}/confirm`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to confirm order");
      toast.success(t("admin.toasts.orderConfirmedPhone"));
      loadOrder();
      router.refresh();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : t("admin.toasts.confirmationFailed"));
    } finally {
      setActionLoading(false);
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteText.trim()) return;
    setSavingNote(true);
    try {
      const res = await fetch(`/api/admin/orders/${orderId}/note`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ note: noteText.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to add note");
      toast.success(t("admin.toasts.noteSaved"));
      setNoteText("");
      loadOrder();
      router.refresh();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : t("admin.toasts.noteFailed"));
    } finally {
      setSavingNote(false);
    }
  };

  const handleLogContact = async (
    result: "ANSWERED" | "NO_ANSWER" | "BUSY" | "WRONG_NUMBER"
  ) => {
    setActionLoading(true);
    try {
      const res = await fetch(`/api/admin/orders/${orderId}/contact-log`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ result }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to log contact");
      toast.success(t("admin.toasts.callLogged"));
      loadOrder();
      router.refresh();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : t("admin.toasts.logFailed"));
    } finally {
      setActionLoading(false);
    }
  };

  const handleCollectPayment = async () => {
    setActionLoading(true);
    try {
      const amount = customPaymentAmount.trim() ? Number(customPaymentAmount) : undefined;
      const res = await fetch(`/api/admin/orders/${orderId}/payment`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to record payment");
      toast.success(t("admin.toasts.paymentCollected"));
      setPaymentDialogOpen(false);
      loadOrder();
      router.refresh();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : t("admin.toasts.paymentUpdateFailed"));
    } finally {
      setActionLoading(false);
    }
  };

  const handleResendEmail = async () => {
    setActionLoading(true);
    try {
      const res = await fetch(`/api/admin/orders/${orderId}/resend-email`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to resend email");
      toast.success(t("admin.toasts.emailResent"));
      loadOrder();
      router.refresh();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : t("admin.toasts.resendFailed"));
    } finally {
      setActionLoading(false);
    }
  };

  const nextStatus = primaryNextStatus(order.status);
  const isWaitingTooLong =
    order.status === "PENDING" && isWaitingConfirmationTooLong(order.createdAt, 30);
  const whatsappUrl = buildWhatsAppOrderLink({
    locale: order.locale,
    orderNumber: order.orderNumber,
    firstName: order.firstName,
    lastName: order.lastName,
    phone: order.phone,
    city: order.city,
    governorate: order.governorate,
    total: order.total,
    shippingFee: order.shippingFee,
    items: order.items,
  });

  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${order.address}, ${order.city}, ${order.governorate}, Egypt`
  )}`;

  return (
    <div className="space-y-6 pb-20 md:pb-6">
      <OrderHeaderCard
        order={order}
        nextStatus={nextStatus}
        isWaitingTooLong={isWaitingTooLong}
        copiedNumber={copiedNumber}
        actionLoading={actionLoading}
        savingFee={savingFee}
        enableDeliverySheet={enableDeliverySheet}
        onCopyNumber={() => handleCopy(order.orderNumber, "number")}
        onPrimaryAction={handlePrimaryAction}
        onOpenCancel={() => setCancelDialogOpen(true)}
        onReopen={() => void updateStatus("PENDING")}
        onSaveSuggestedFee={(fee) => void handleSaveFee(fee)}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <OrderItemsCard items={order.items} />
          <OrderFinancialsCard
            order={order}
            isEditingFee={isEditingFee}
            setIsEditingFee={setIsEditingFee}
            feeInput={feeInput}
            setFeeInput={setFeeInput}
            savingFee={savingFee}
            actionLoading={actionLoading}
            onSaveFee={(fee) => void handleSaveFee(fee)}
            onOpenPaymentDialog={() => {
              setCustomPaymentAmount(String(order.amountDue));
              setPaymentDialogOpen(true);
            }}
          />
          <OrderTimelineCard events={order.events} />
        </div>

        <div className="space-y-6">
          <OrderCustomerCard
            order={order}
            whatsappUrl={whatsappUrl ?? ""}
            mapsUrl={mapsUrl}
            copiedAddress={copiedAddress}
            actionLoading={actionLoading}
            onCopyAddress={() =>
              handleCopy(`${order.address}, ${order.city}, ${order.governorate}`, "address")
            }
            onResendEmail={() => void handleResendEmail()}
          />
          <OrderConfirmationCard
            order={order}
            actionLoading={actionLoading}
            onConfirmOrder={() => void handleConfirmOrder()}
            onLogContact={(res) => void handleLogContact(res)}
          />
          <OrderNotesCard
            adminNote={order.adminNote}
            noteText={noteText}
            setNoteText={setNoteText}
            savingNote={savingNote}
            onAddNote={handleAddNote}
          />
        </div>
      </div>

      <OrderDetailDialogs
        orderNumber={order.orderNumber}
        actionLoading={actionLoading}
        cancelDialogOpen={cancelDialogOpen}
        setCancelDialogOpen={setCancelDialogOpen}
        onConfirmCancel={() => void updateStatus("CANCELLED")}
        paymentDialogOpen={paymentDialogOpen}
        setPaymentDialogOpen={setPaymentDialogOpen}
        customPaymentAmount={customPaymentAmount}
        setCustomPaymentAmount={setCustomPaymentAmount}
        onConfirmPayment={() => void handleCollectPayment()}
        shipDialogOpen={shipDialogOpen}
        setShipDialogOpen={setShipDialogOpen}
        courierName={courierName}
        setCourierName={setCourierName}
        trackingNumber={trackingNumber}
        setTrackingNumber={setTrackingNumber}
        onConfirmShip={() => void updateStatus("SHIPPED", { courierName, trackingNumber })}
      />
    </div>
  );
}
