"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import toast from "react-hot-toast";
import {
  Copy,
  Check,
  Phone,
  MessageCircle,
  MapPin,
  AlertTriangle,
  CheckCircle2,
  RotateCcw,
  CreditCard,
  DollarSign,
  User,
  History,
  FileText,
  ExternalLink,
  Package,
} from "lucide-react";
import { PageHeader } from "@/components/admin/PageHeader";
import { OrderStatusBadge } from "@/components/admin/OrderStatusBadge";
import { formatPrice } from "@/lib/utils";
import { formatStoreDateTime, formatRelativeTime, isWaitingConfirmationTooLong } from "@/lib/time";
import { buildWhatsAppOrderLink } from "@/lib/whatsapp-message";
import { parseBundleSnapshot } from "@/lib/bundle";
import { primaryNextStatus, type OrderStatus } from "@/lib/order-transitions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export interface OrderEvent {
  id: string;
  type: string;
  message: string;
  meta: string | null;
  actorEmail: string | null;
  createdAt: string;
}

export interface OrderDetailItem {
  id: string;
  name: string;
  size: string | null;
  quantity: number;
  price: number;
  bundleItemsSnapshot?: string | null;
  product?: {
    id: string;
    name: string;
    imageUrl: string;
    slug: string;
  };
}

export interface OrderDetail {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  confirmationStatus: "NOT_CONTACTED" | "NO_ANSWER" | "CONFIRMED";
  paymentStatus: "PENDING" | "COLLECTED";
  paymentCollectedAt: string | null;
  paymentCollectedAmount: number | null;
  confirmedAt: string | null;
  adminNote: string | null;
  lastEmailStatus: string | null;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  governorate: string;
  notes: string | null;
  subtotal: number;
  discount: number;
  total: number;
  shippingFee: number | null;
  amountDue: number;
  shippingFeeMissing: boolean;
  previousOrdersCount: number;
  suggestedShippingFee: number | null;
  createdAt: string;
  items: OrderDetailItem[];
  events: OrderEvent[];
}

const STEPPER_STAGES: Array<{ key: OrderStatus; label: string }> = [
  { key: "PENDING", label: "Placed" },
  { key: "CONFIRMED", label: "Confirmed" },
  { key: "PROCESSING", label: "Processing" },
  { key: "SHIPPED", label: "Shipped" },
  { key: "DELIVERED", label: "Delivered" },
];

export function OrderDetailClient({ initialOrder }: { initialOrder: OrderDetail }) {
  const router = useRouter();
  const orderId = initialOrder.id;

  const [order, setOrder] = useState<OrderDetail>(initialOrder);
  const [feeInput, setFeeInput] = useState(
    initialOrder.shippingFee !== null ? String(initialOrder.shippingFee) : ""
  );
  const [isEditingFee, setIsEditingFee] = useState(false);
  const [savingFee, setSavingFee] = useState(false);

  // New Note input
  const [noteText, setNoteText] = useState("");
  const [savingNote, setSavingNote] = useState(false);

  // Actions loading
  const [actionLoading, setActionLoading] = useState(false);
  const [copiedNumber, setCopiedNumber] = useState(false);
  const [copiedAddress, setCopiedAddress] = useState(false);

  // Confirm cancel dialog
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  // Mark payment dialog
  const [paymentDialogOpen, setPaymentDialogOpen] = useState(false);
  const [customPaymentAmount, setCustomPaymentAmount] = useState(String(initialOrder.amountDue));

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
      toast.success("Order number copied");
      setTimeout(() => setCopiedNumber(false), 2000);
    } else {
      setCopiedAddress(true);
      toast.success("Address copied");
      setTimeout(() => setCopiedAddress(false), 2000);
    }
  };

  const updateStatus = async (nextStatus: OrderStatus) => {
    setActionLoading(true);
    try {
      const res = await fetch(`/api/admin/orders/${orderId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to update status");
      }
      toast.success(`Order status changed to ${nextStatus}`);
      setCancelDialogOpen(false);
      loadOrder();
      router.refresh();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Update failed");
    } finally {
      setActionLoading(false);
    }
  };

  const handleSaveFee = async (feeToSave?: number | null) => {
    setSavingFee(true);
    try {
      const val = feeToSave !== undefined ? feeToSave : (feeInput.trim() === "" ? null : Number(feeInput));
      const res = await fetch(`/api/admin/orders/${orderId}/shipping`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ shippingFee: val }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to save delivery fee");
      }
      toast.success("Delivery fee updated");
      setIsEditingFee(false);
      loadOrder();
      router.refresh();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Fee update failed");
    } finally {
      setSavingFee(false);
    }
  };

  const handleConfirmOrder = async () => {
    setActionLoading(true);
    try {
      const res = await fetch(`/api/admin/orders/${orderId}/confirm`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to confirm order");
      toast.success("Order confirmed with customer!");
      loadOrder();
      router.refresh();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Confirmation failed");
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
      toast.success("Note saved");
      setNoteText("");
      loadOrder();
      router.refresh();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Note failed");
    } finally {
      setSavingNote(false);
    }
  };

  const handleLogContact = async (result: "ANSWERED" | "NO_ANSWER" | "BUSY" | "WRONG_NUMBER") => {
    setActionLoading(true);
    try {
      const res = await fetch(`/api/admin/orders/${orderId}/contact-log`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ result }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to log contact");
      toast.success("Call result logged");
      loadOrder();
      router.refresh();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Log failed");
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
      toast.success("Payment marked collected!");
      setPaymentDialogOpen(false);
      loadOrder();
      router.refresh();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Payment update failed");
    } finally {
      setActionLoading(false);
    }
  };

  const handleResendEmail = async () => {
    setActionLoading(true);
    try {
      const res = await fetch(`/api/admin/orders/${orderId}/resend-email`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to resend email");
      toast.success("Confirmation email resent successfully!");
      loadOrder();
      router.refresh();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Resend failed");
    } finally {
      setActionLoading(false);
    }
  };

  const nextStatus = primaryNextStatus(order.status);
  const isWaitingTooLong = order.status === "PENDING" && isWaitingConfirmationTooLong(order.createdAt, 30);
  const whatsappUrl = buildWhatsAppOrderLink({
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
      {/* Page Header */}
      <PageHeader
        title={`Order #${order.orderNumber}`}
        description={`Placed ${formatStoreDateTime(order.createdAt)} (${formatRelativeTime(order.createdAt)})`}
        breadcrumbs={[
          { label: "Dashboard", href: "/admin" },
          { label: "Orders", href: "/admin/orders" },
          { label: order.orderNumber },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleCopy(order.orderNumber, "number")}
              className="rounded-xl border-line"
            >
              {copiedNumber ? <Check className="h-4 w-4 text-green-600 mr-1.5" /> : <Copy className="h-4 w-4 mr-1.5" />}
              Copy #
            </Button>

            {nextStatus && (
              <Button
                size="sm"
                onClick={() => updateStatus(nextStatus)}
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
                onClick={() => setCancelDialogOpen(true)}
                className="rounded-xl border-line text-red-600 hover:bg-red-50"
              >
                Cancel Order
              </Button>
            )}

            {order.status === "CANCELLED" && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => updateStatus("PENDING")}
                disabled={actionLoading}
                className="rounded-xl border-line text-green-700 hover:bg-green-50"
              >
                <RotateCcw className="h-4 w-4 mr-1.5" />
                Reopen Order
              </Button>
            )}
          </div>
        }
      />

      {/* Status & Markers Row */}
      <div className="flex flex-wrap items-center gap-3">
        <OrderStatusBadge status={order.status} />

        {/* Confirmation Marker */}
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

        {/* Payment Marker */}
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

      {/* Attention Strip */}
      {(order.shippingFeeMissing || isWaitingTooLong || order.previousOrdersCount > 0) && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 space-y-2 text-sm text-amber-900">
          <div className="flex items-center gap-2 font-semibold">
            <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0" />
            <span>Order Attention Items:</span>
          </div>
          <ul className="list-disc pl-7 space-y-1 text-xs md:text-sm">
            {order.shippingFeeMissing && (
              <li className="flex flex-wrap items-center gap-2">
                <span>Delivery fee has not been recorded yet.</span>
                {order.suggestedShippingFee !== null && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleSaveFee(order.suggestedShippingFee)}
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

      {/* Progress Stepper */}
      {order.status !== "CANCELLED" ? (
        <div className="rounded-2xl border border-line bg-surface p-6 shadow-luxury-sm">
          <div className="flex items-center justify-between">
            {STEPPER_STAGES.map((stage, idx) => {
              const currentIdx = STEPPER_STAGES.findIndex((s) => s.key === order.status);
              const isPast = idx <= currentIdx;
              const isCurrent = stage.key === order.status;

              return (
                <div key={stage.key} className="flex-1 flex flex-col items-center relative">
                  {/* Connector bar */}
                  {idx > 0 && (
                    <div
                      className={cn(
                        "absolute top-4 -left-1/2 w-full h-1 -z-0",
                        idx <= currentIdx ? "bg-primary" : "bg-line/60"
                      )}
                    />
                  )}
                  {/* Step circle */}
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

      {/* Main Grid: 2 cols on lg */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left Column (2 spans): Items & Financials */}
        <div className="lg:col-span-2 space-y-6">
          {/* Order Items Section */}
          <div className="rounded-2xl border border-line bg-surface p-6 shadow-luxury-sm space-y-4">
            <h3 className="font-sans text-base font-semibold text-primary flex items-center gap-2">
              <Package className="h-5 w-5" />
              Products Ordered ({order.items.length})
            </h3>

            <div className="divide-y divide-line">
              {order.items.map((item) => {
                const bundleSnapshot = parseBundleSnapshot(item.bundleItemsSnapshot);

                return (
                  <div key={item.id} className="py-4 first:pt-0 last:pb-0 space-y-2">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-3">
                        {item.product?.imageUrl ? (
                          <div className="relative h-14 w-14 overflow-hidden rounded-xl border border-line shrink-0">
                            <Image
                              src={item.product.imageUrl}
                              alt={item.name}
                              fill
                              className="object-cover"
                            />
                          </div>
                        ) : (
                          <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-canvas border border-line text-muted shrink-0">
                            <Package className="h-6 w-6" />
                          </div>
                        )}
                        <div>
                          <p className="font-semibold text-ink text-sm md:text-base">{item.name}</p>
                          <div className="flex flex-wrap items-center gap-2 text-xs text-muted mt-0.5">
                            {item.size && (
                              <span className="rounded bg-canvas px-1.5 py-0.5 border border-line">
                                Size: {item.size}
                              </span>
                            )}
                            <span>Qty: {item.quantity}</span>
                            <span>×</span>
                            <span>{formatPrice(item.price)}</span>
                          </div>
                        </div>
                      </div>

                      <div className="text-right">
                        <p className="font-bold text-ink text-sm md:text-base">
                          {formatPrice(item.price * item.quantity)}
                        </p>
                      </div>
                    </div>

                    {/* Bundle Breakdown if bundle */}
                    {bundleSnapshot && (
                      <div className="ml-17 rounded-xl bg-canvas p-3 border border-line/60 space-y-1.5 text-xs">
                        <p className="font-semibold text-primary text-[11px] uppercase tracking-wider">
                          Bundle Components:
                        </p>
                        <div className="space-y-1">
                          {bundleSnapshot.map((comp, idx) => (
                            <div key={idx} className="flex justify-between text-muted">
                              <span>
                                {comp.quantity}× {comp.name} {comp.size ? `(${comp.size})` : ""}
                              </span>
                              <span>{formatPrice(comp.effectiveUnitPrice)} ea</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Financial Breakdown & Delivery Fee Edit */}
          <div className="rounded-2xl border border-line bg-surface p-6 shadow-luxury-sm space-y-4">
            <h3 className="font-sans text-base font-semibold text-primary flex items-center gap-2">
              <CreditCard className="h-5 w-5" />
              Financial Breakdown (Cash on Delivery)
            </h3>

            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between text-muted">
                <span>Products Subtotal</span>
                <span className="font-medium text-ink">{formatPrice(order.subtotal)}</span>
              </div>

              {order.discount > 0 && (
                <div className="flex justify-between text-green-700">
                  <span>Discount</span>
                  <span>-{formatPrice(order.discount)}</span>
                </div>
              )}

              {/* Delivery Fee Line */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line/60 pt-2.5">
                <div className="flex items-center gap-2">
                  <span className="text-muted">Delivery Fee</span>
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
                        placeholder="EGP"
                        className="w-24 h-8 text-right rounded-lg text-xs"
                      />
                      <Button
                        size="sm"
                        onClick={() => handleSaveFee()}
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

              {/* Grand Total Due */}
              <div className="flex justify-between items-baseline border-t-2 border-line pt-3 text-base md:text-lg font-bold">
                <span className="text-ink">Total Cash Due on Delivery</span>
                <span className="text-primary text-xl font-extrabold">{formatPrice(order.amountDue)}</span>
              </div>
            </div>

            {/* Payment Collection Action */}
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
                  onClick={() => {
                    setCustomPaymentAmount(String(order.amountDue));
                    setPaymentDialogOpen(true);
                  }}
                  disabled={actionLoading}
                  className="bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold"
                >
                  <DollarSign className="h-4 w-4 mr-1" />
                  Mark Payment Collected
                </Button>
              ) : (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-800 bg-emerald-100 px-2.5 py-1 rounded-full">
                  <Check className="h-3.5 w-3.5" /> Collected
                </span>
              )}
            </div>
          </div>

          {/* Audit Timeline Section */}
          <div className="rounded-2xl border border-line bg-surface p-6 shadow-luxury-sm space-y-4">
            <h3 className="font-sans text-base font-semibold text-primary flex items-center gap-2">
              <History className="h-5 w-5" />
              Order Event Timeline ({order.events.length})
            </h3>

            <div className="relative pl-6 space-y-6 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-line">
              {order.events.map((evt) => (
                <div key={evt.id} className="relative group text-xs md:text-sm">
                  {/* Bullet */}
                  <span className="absolute -left-6 top-1.5 h-3.5 w-3.5 rounded-full border-2 border-surface bg-primary" />
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="font-semibold text-ink">{evt.message}</span>
                    <span className="text-[11px] text-muted font-mono">
                      {formatStoreDateTime(evt.createdAt)}
                    </span>
                  </div>
                  {evt.actorEmail && (
                    <p className="text-[11px] text-muted mt-0.5">By {evt.actorEmail}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column (1 span): Customer & Actions */}
        <div className="space-y-6">
          {/* Customer Details Card */}
          <div className="rounded-2xl border border-line bg-surface p-6 shadow-luxury-sm space-y-4">
            <h3 className="font-sans text-base font-semibold text-primary flex items-center gap-2">
              <User className="h-5 w-5" />
              Customer Details
            </h3>

            <div className="space-y-3 text-sm">
              <div>
                <p className="text-xs font-semibold text-muted">Customer Name</p>
                <p className="font-bold text-ink text-base">{order.firstName} {order.lastName}</p>
              </div>

              <div>
                <p className="text-xs font-semibold text-muted">Phone Number</p>
                <div className="flex items-center justify-between gap-2 mt-0.5">
                  <a
                    href={`tel:${order.phone}`}
                    className="font-mono font-bold text-primary hover:underline text-base"
                  >
                    {order.phone}
                  </a>
                  <div className="flex gap-1.5">
                    <Button
                      size="sm"
                      variant="outline"
                      asChild
                      className="h-8 px-2 rounded-lg border-line text-emerald-700 hover:bg-emerald-50"
                      title="Open WhatsApp chat"
                    >
                      <a href={whatsappUrl || "#"} target="_blank" rel="noopener noreferrer">
                        <MessageCircle className="h-4 w-4" />
                      </a>
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      asChild
                      className="h-8 px-2 rounded-lg border-line text-blue-700 hover:bg-blue-50"
                      title="Call Phone"
                    >
                      <a href={`tel:${order.phone}`}>
                        <Phone className="h-4 w-4" />
                      </a>
                    </Button>
                  </div>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-muted">Email Address</p>
                <div className="flex items-center justify-between gap-2 mt-0.5">
                  <a
                    href={`mailto:${order.email}`}
                    className="text-xs text-ink hover:underline truncate"
                  >
                    {order.email}
                  </a>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={handleResendEmail}
                    disabled={actionLoading}
                    className="h-6 px-2 text-[10px] rounded border-line"
                    title="Resend receipt email"
                  >
                    Resend
                  </Button>
                </div>
              </div>

              <div className="border-t border-line/60 pt-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-muted">Shipping Address</p>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleCopy(`${order.address}, ${order.city}, ${order.governorate}`, "address")}
                    className="h-6 px-1.5 text-xs text-muted hover:text-ink"
                  >
                    {copiedAddress ? <Check className="h-3 w-3 text-green-600 mr-1" /> : <Copy className="h-3 w-3 mr-1" />}
                    Copy
                  </Button>
                </div>
                <p className="text-sm font-medium text-ink mt-1">
                  {order.address}
                </p>
                <p className="text-xs text-muted mt-0.5">
                  {order.city}, {order.governorate}
                </p>
                <div className="mt-2">
                  <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-primary hover:underline font-semibold"
                  >
                    <MapPin className="h-3.5 w-3.5" />
                    Open in Google Maps
                    <ExternalLink className="h-3 w-3 ml-0.5" />
                  </a>
                </div>
              </div>

              {order.notes && (
                <div className="border-t border-line/60 pt-3">
                  <p className="text-xs font-semibold text-muted">Customer Order Notes</p>
                  <p className="text-xs text-ink bg-canvas p-2.5 rounded-lg border border-line mt-1 whitespace-pre-wrap">
                    {order.notes}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Confirmation & Call Log Widget */}
          <div className="rounded-2xl border border-line bg-surface p-6 shadow-luxury-sm space-y-4">
            <h3 className="font-sans text-base font-semibold text-primary flex items-center gap-2">
              <Phone className="h-5 w-5" />
              Phone Confirmation
            </h3>

            <div className="space-y-3">
              {order.confirmationStatus !== "CONFIRMED" ? (
                <>
                  <Button
                    onClick={handleConfirmOrder}
                    disabled={actionLoading}
                    className="w-full bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl font-bold py-2.5 shadow-luxury-sm"
                  >
                    <CheckCircle2 className="h-4 w-4 mr-2" />
                    Confirm with Customer
                  </Button>

                  <p className="text-[11px] text-muted text-center">
                    Log an unsuccessful phone call attempt:
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleLogContact("NO_ANSWER")}
                      disabled={actionLoading}
                      className="rounded-lg border-line text-xs"
                    >
                      No Answer
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleLogContact("BUSY")}
                      disabled={actionLoading}
                      className="rounded-lg border-line text-xs"
                    >
                      Busy
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleLogContact("WRONG_NUMBER")}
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
                  <p className="text-sm font-bold text-emerald-800">Confirmed by Phone</p>
                  {order.confirmedAt && (
                    <p className="text-xs text-emerald-600">
                      On {formatStoreDateTime(order.confirmedAt)}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Internal Admin Note Card */}
          <div className="rounded-2xl border border-line bg-surface p-6 shadow-luxury-sm space-y-4">
            <h3 className="font-sans text-base font-semibold text-primary flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Internal Admin Notes
            </h3>
            <p className="text-xs text-muted">
              Only visible to admins. Customers never see these notes.
            </p>

            {order.adminNote && (
              <div className="rounded-xl bg-canvas p-3 border border-line text-xs text-ink whitespace-pre-wrap">
                {order.adminNote}
              </div>
            )}

            <form onSubmit={handleAddNote} className="space-y-2">
              <Textarea
                placeholder="Append internal note..."
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                className="text-xs rounded-xl border-line min-h-[70px]"
              />
              <Button
                type="submit"
                size="sm"
                disabled={savingNote || !noteText.trim()}
                className="w-full rounded-xl bg-primary text-white hover:bg-primary-hover text-xs font-semibold"
              >
                {savingNote ? "Saving..." : "Add Admin Note"}
              </Button>
            </form>
          </div>
        </div>
      </div>

      {/* Cancel Order Dialog */}
      <Dialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
        <DialogContent className="rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-red-700 flex items-center gap-2">
              <AlertTriangle className="h-5 w-5" />
              Cancel Order #{order.orderNumber}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2 text-sm text-ink">
            <p>
              Are you sure you want to cancel this order?
            </p>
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
              onClick={() => updateStatus("CANCELLED")}
              disabled={actionLoading}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              Confirm Cancellation
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Collect Payment Dialog */}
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
              onClick={handleCollectPayment}
              disabled={actionLoading}
              className="bg-primary text-white hover:bg-primary-hover"
            >
              Confirm Collected
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
