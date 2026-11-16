"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Image from "next/image";
import toast from "react-hot-toast";
import {
  Copy,
  Check,
  Phone,
  MessageCircle,
  Mail,
  MapPin,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Truck,
  RotateCcw,
  Send,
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

interface OrderEvent {
  id: string;
  type: string;
  message: string;
  meta: string | null;
  actorEmail: string | null;
  createdAt: string;
}

interface OrderDetailItem {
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

interface OrderDetail {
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

export default function AdminOrderDetailPage() {
  const params = useParams();
  const router = useRouter();
  const orderId = params.id as string;

  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Quick state management
  const [feeInput, setFeeInput] = useState("");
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
  const [customPaymentAmount, setCustomPaymentAmount] = useState("");

  const loadOrder = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch(`/api/admin/orders/${orderId}`);
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || "Failed to load order");
      }
      const data: OrderDetail = await res.json();
      setOrder(data);
      setFeeInput(data.shippingFee !== null ? String(data.shippingFee) : "");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Error loading order");
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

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
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Resend failed");
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse" aria-busy="true">
        <div className="h-8 w-64 rounded-xl bg-blush/30" />
        <div className="h-20 w-full rounded-2xl bg-blush/20" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-6">
            <div className="h-64 rounded-2xl bg-blush/15" />
            <div className="h-48 rounded-2xl bg-blush/15" />
          </div>
          <div className="space-y-6">
            <div className="h-48 rounded-2xl bg-blush/20" />
            <div className="h-48 rounded-2xl bg-blush/20" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="rounded-2xl border border-line bg-surface p-12 text-center shadow-luxury">
        <XCircle className="mx-auto h-12 w-12 text-primary/60 mb-3" />
        <h2 className="text-xl font-bold text-ink">{error || "Order not found"}</h2>
        <Button onClick={() => router.push("/admin/orders")} className="mt-4 rounded-xl">
          Back to Orders
        </Button>
      </div>
    );
  }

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
                    className="h-6 px-2 text-xs rounded-lg border-amber-400 bg-white hover:bg-amber-100"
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
        <div className="rounded-2xl border border-red-200 bg-red-50 p-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <XCircle className="h-6 w-6 text-red-600 shrink-0" />
            <div>
              <p className="font-bold text-red-900">Order is Cancelled</p>
              <p className="text-xs text-red-700">
                All reserved items and bundle components were automatically returned to active catalogue inventory.
              </p>
            </div>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={() => updateStatus("PENDING")}
            className="rounded-xl border-red-300 text-red-800 hover:bg-red-100"
          >
            Reopen Order
          </Button>
        </div>
      )}

      {/* Main Grid: Left Column (Items, Totals, Timeline) | Right Column (Customer, Actions, Payment, Email) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left Column (2 Cols on lg) */}
        <div className="space-y-6 lg:col-span-2">
          {/* Items Card */}
          <div className="rounded-2xl border border-line bg-surface p-6 shadow-luxury-sm space-y-4">
            <div className="flex items-center justify-between border-b border-line pb-3">
              <h2 className="font-sans text-base font-bold text-ink">
                Ordered Products ({order.items.length})
              </h2>
            </div>

            <div className="divide-y divide-line/60">
              {order.items.map((item) => {
                const snapshot = item.bundleItemsSnapshot
                  ? parseBundleSnapshot(item.bundleItemsSnapshot)
                  : null;

                return (
                  <div key={item.id} className="py-4 first:pt-0 last:pb-0 space-y-2">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-center gap-3.5">
                        <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-line bg-canvas">
                          {item.product?.imageUrl ? (
                            <Image
                              src={item.product.imageUrl}
                              alt={item.name}
                              fill
                              sizes="56px"
                              className="object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-muted">
                              <Package className="h-6 w-6" />
                            </div>
                          )}
                        </div>
                        <div>
                          <p className="font-semibold text-ink text-sm">
                            {item.name}
                            {item.size && (
                              <span className="ml-1.5 text-xs text-muted font-normal">
                                ({item.size})
                              </span>
                            )}
                          </p>
                          <p className="text-xs text-muted mt-0.5">
                            {item.quantity} × {formatPrice(item.price)}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="font-bold text-ink text-sm">
                          {formatPrice(item.price * item.quantity)}
                        </span>
                      </div>
                    </div>

                    {/* Bundle components breakdown if this line is a bundle */}
                    {snapshot && snapshot.length > 0 && (
                      <div className="ml-16 rounded-xl border border-primary/20 bg-blush/20 p-3 space-y-1.5 text-xs">
                        <div className="flex items-center justify-between font-semibold text-primary">
                          <span>Bundle Components:</span>
                          <span className="text-[10px] uppercase font-bold tracking-wider">Bundle</span>
                        </div>
                        {snapshot.map((comp, cIdx) => (
                          <div key={cIdx} className="flex justify-between pl-2 border-l border-primary/40 text-ink/80">
                            <span>
                              {comp.quantity * item.quantity}× {comp.name}
                              {comp.size ? ` (${comp.size})` : ""}
                            </span>
                            <span className="font-mono text-muted">
                              {formatPrice(comp.effectiveUnitPrice)} each
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Totals & Delivery Fee Card */}
          <div className="rounded-2xl border border-line bg-surface p-6 shadow-luxury-sm space-y-4">
            <h2 className="font-sans text-base font-bold text-ink border-b border-line pb-3">
              Payment & Fee Summary
            </h2>

            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between text-muted">
                <span>Products Subtotal:</span>
                <span className="font-medium text-ink">{formatPrice(order.subtotal)}</span>
              </div>

              {order.discount > 0 && (
                <div className="flex justify-between text-green-700">
                  <span>Discount:</span>
                  <span className="font-medium">-{formatPrice(order.discount)}</span>
                </div>
              )}

              {/* Delivery Fee with Inline Edit */}
              <div className="flex items-center justify-between text-muted pt-1 border-t border-line/40">
                <div className="flex items-center gap-1.5">
                  <Truck className="h-4 w-4 text-primary" />
                  <span>Delivery Fee ({order.governorate}):</span>
                </div>

                {isEditingFee ? (
                  <div className="flex items-center gap-2">
                    <Input
                      type="number"
                      step="5"
                      min="0"
                      value={feeInput}
                      onChange={(e) => setFeeInput(e.target.value)}
                      placeholder="e.g. 50"
                      className="h-8 w-24 text-right rounded-lg"
                    />
                    <Button
                      size="sm"
                      onClick={() => handleSaveFee()}
                      disabled={savingFee}
                      className="h-8 px-2.5 text-xs rounded-lg"
                    >
                      Save
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setIsEditingFee(false)}
                      className="h-8 px-2 text-xs"
                    >
                      Cancel
                    </Button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <span className={cn("font-medium", order.shippingFeeMissing ? "text-amber-600" : "text-ink")}>
                      {order.shippingFee !== null ? formatPrice(order.shippingFee) : "Fee pending"}
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsEditingFee(true)}
                      className="text-xs text-primary hover:underline ml-1 font-semibold"
                    >
                      Edit
                    </button>
                  </div>
                )}
              </div>

              {/* Large Grand Total Callout */}
              <div className="mt-4 rounded-xl border border-line bg-blush/30 p-4 flex items-center justify-between">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-muted block">
                    Amount to Collect (Cash On Delivery)
                  </span>
                  <span className="text-2xl font-bold text-primary">{formatPrice(order.amountDue)}</span>
                </div>
                <div className="text-right">
                  <span className="text-xs text-muted block">
                    {order.paymentStatus === "COLLECTED" ? "Status: Collected" : "Payment Method: COD"}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Activity Log & Internal Notes */}
          <div className="rounded-2xl border border-line bg-surface p-6 shadow-luxury-sm space-y-4">
            <div className="flex items-center justify-between border-b border-line pb-3">
              <div className="flex items-center gap-2 font-bold text-ink">
                <History className="h-5 w-5 text-primary" />
                <h2>Order Timeline & Activity Log</h2>
              </div>
              <span className="text-xs text-muted">{order.events?.length || 0} event(s)</span>
            </div>

            {/* Note input box */}
            <form onSubmit={handleAddNote} className="space-y-2">
              <Textarea
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="Add an internal note (only visible to team, not customer)..."
                rows={2}
                className="rounded-xl border-line text-sm resize-none focus:border-primary"
              />
              <div className="flex justify-end">
                <Button
                  type="submit"
                  size="sm"
                  disabled={savingNote || !noteText.trim()}
                  className="rounded-xl bg-primary text-white hover:bg-primary-hover"
                >
                  <Send className="h-3.5 w-3.5 mr-1.5" />
                  {savingNote ? "Saving..." : "Add Note"}
                </Button>
              </div>
            </form>

            {/* Timeline Events list */}
            <div className="space-y-3 pt-2">
              {order.events && order.events.length > 0 ? (
                order.events.map((evt) => (
                  <div key={evt.id} className="flex items-start gap-3 text-xs border-l-2 border-primary/30 pl-3 py-1">
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-ink uppercase tracking-wider text-[10px]">
                          {evt.type}
                        </span>
                        <span className="text-muted" title={formatStoreDateTime(evt.createdAt)}>
                          {formatRelativeTime(evt.createdAt)}
                        </span>
                      </div>
                      <p className="text-ink/90 text-sm mt-0.5">{evt.message}</p>
                      {evt.actorEmail && (
                        <p className="text-muted/70 text-[10px] mt-0.5">by {evt.actorEmail}</p>
                      )}
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-xs text-muted text-center py-4">No activity logged yet.</p>
              )}
            </div>
          </div>
        </div>

        {/* Right Column (Sticky on desktop) */}
        <div className="space-y-6 lg:sticky lg:top-20 self-start">
          {/* Customer Card */}
          <div className="rounded-2xl border border-line bg-surface p-5 shadow-luxury-sm space-y-3">
            <div className="flex items-center justify-between border-b border-line pb-2.5">
              <div className="flex items-center gap-2 font-bold text-ink">
                <User className="h-4 w-4 text-primary" />
                <h3 className="text-sm">Customer Details</h3>
              </div>
              {order.previousOrdersCount > 0 && (
                <span className="rounded-full bg-green-100 text-green-800 px-2 py-0.5 text-[10px] font-bold">
                  Repeat Customer ({order.previousOrdersCount})
                </span>
              )}
            </div>

            <div className="space-y-2 text-sm">
              <p className="font-semibold text-ink">
                {order.firstName} {order.lastName}
              </p>

              {/* Phone + Actions */}
              <div className="flex items-center justify-between bg-canvas/60 rounded-xl p-2.5 border border-line/60">
                <span className="font-mono text-sm text-ink">{order.phone}</span>
                <div className="flex items-center gap-1.5">
                  <a
                    href={`tel:${order.phone}`}
                    className="p-1.5 rounded-lg border border-line bg-surface hover:text-primary"
                    title="Call"
                  >
                    <Phone className="h-3.5 w-3.5" />
                  </a>
                  {whatsappUrl && (
                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-1.5 rounded-lg border border-green-300 bg-green-50 text-green-700"
                      title="WhatsApp"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              </div>

              {/* Email */}
              <div className="flex items-center justify-between text-xs text-muted pt-1">
                <span className="truncate max-w-[180px]">{order.email}</span>
                <a href={`mailto:${order.email}`} className="text-primary hover:underline flex items-center gap-1">
                  <Mail className="h-3 w-3" />
                  Email
                </a>
              </div>

              {/* Address */}
              <div className="bg-canvas/60 rounded-xl p-3 border border-line/60 space-y-1.5 text-xs text-ink mt-2">
                <div className="flex items-center justify-between text-muted">
                  <span className="font-semibold flex items-center gap-1 text-primary">
                    <MapPin className="h-3.5 w-3.5" />
                    Delivery Address
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleCopy(`${order.address}, ${order.city}, ${order.governorate}`, "address")}
                      className="text-primary hover:underline"
                    >
                      {copiedAddress ? "Copied" : "Copy"}
                    </button>
                    <a
                      href={mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary hover:underline flex items-center gap-0.5"
                    >
                      Maps <ExternalLink className="h-2.5 w-2.5" />
                    </a>
                  </div>
                </div>
                <p className="font-medium">{order.address}</p>
                <p className="text-muted">{order.city}, {order.governorate}</p>
              </div>

              {/* Customer Order Notes */}
              {order.notes && (
                <div className="rounded-xl border border-primary/20 bg-blush/20 p-3 text-xs space-y-1">
                  <span className="font-semibold text-primary flex items-center gap-1">
                    <FileText className="h-3 w-3" />
                    Customer Note:
                  </span>
                  <p className="text-ink">{order.notes}</p>
                </div>
              )}
            </div>
          </div>

          {/* Confirmation Workflow Card */}
          <div className="rounded-2xl border border-line bg-surface p-5 shadow-luxury-sm space-y-3.5">
            <div className="flex items-center justify-between border-b border-line pb-2.5">
              <h3 className="text-sm font-bold text-ink">Order Confirmation</h3>
              <span
                className={cn(
                  "text-[10px] font-bold uppercase rounded-full px-2 py-0.5",
                  order.confirmationStatus === "CONFIRMED"
                    ? "bg-green-100 text-green-800"
                    : "bg-blush text-primary"
                )}
              >
                {order.confirmationStatus}
              </span>
            </div>

            <p className="text-xs text-muted">
              Call the customer or message on WhatsApp to confirm delivery address and cash amount before shipping.
            </p>

            {/* Quick Call Log buttons */}
            <div className="space-y-1.5">
              <span className="text-[11px] font-semibold text-muted block">Log Call Result:</span>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleLogContact("ANSWERED")}
                  disabled={actionLoading}
                  className="h-8 text-xs rounded-xl border-line hover:border-green-400"
                >
                  Answered
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleLogContact("NO_ANSWER")}
                  disabled={actionLoading}
                  className="h-8 text-xs rounded-xl border-line text-amber-700 hover:bg-amber-50"
                >
                  No Answer
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleLogContact("BUSY")}
                  disabled={actionLoading}
                  className="h-8 text-xs rounded-xl border-line text-muted"
                >
                  Busy
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleLogContact("WRONG_NUMBER")}
                  disabled={actionLoading}
                  className="h-8 text-xs rounded-xl border-line text-red-600"
                >
                  Wrong Number
                </Button>
              </div>
            </div>

            {/* Confirm button */}
            {order.confirmationStatus !== "CONFIRMED" && (
              <Button
                type="button"
                onClick={handleConfirmOrder}
                disabled={actionLoading}
                className="w-full rounded-xl bg-green-600 hover:bg-green-700 text-white font-semibold text-xs h-9"
              >
                <CheckCircle2 className="h-4 w-4 mr-1.5" />
                Confirm Order
              </Button>
            )}
          </div>

          {/* Payment Card */}
          <div className="rounded-2xl border border-line bg-surface p-5 shadow-luxury-sm space-y-3">
            <div className="flex items-center justify-between border-b border-line pb-2.5">
              <div className="flex items-center gap-1.5 font-bold text-ink">
                <CreditCard className="h-4 w-4 text-primary" />
                <h3 className="text-sm">Cash On Delivery</h3>
              </div>
              <span
                className={cn(
                  "text-[10px] font-bold uppercase rounded-full px-2 py-0.5",
                  order.paymentStatus === "COLLECTED"
                    ? "bg-green-100 text-green-800"
                    : "bg-canvas border text-muted"
                )}
              >
                {order.paymentStatus}
              </span>
            </div>

            <div className="flex items-center justify-between text-sm">
              <span className="text-muted">Total Due:</span>
              <span className="font-bold text-ink text-base">{formatPrice(order.amountDue)}</span>
            </div>

            {order.paymentStatus !== "COLLECTED" ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setCustomPaymentAmount(String(order.amountDue));
                  setPaymentDialogOpen(true);
                }}
                className="w-full rounded-xl border-line hover:border-primary text-xs h-9"
              >
                <DollarSign className="h-3.5 w-3.5 mr-1.5 text-primary" />
                Mark Payment Collected
              </Button>
            ) : (
              <p className="text-xs text-green-700 font-medium">
                ✓ Payment recorded on {order.paymentCollectedAt ? formatStoreDateTime(order.paymentCollectedAt) : "delivery"}.
              </p>
            )}
          </div>

          {/* Email Card */}
          <div className="rounded-2xl border border-line bg-surface p-5 shadow-luxury-sm space-y-3">
            <div className="flex items-center justify-between border-b border-line pb-2.5">
              <div className="flex items-center gap-1.5 font-bold text-ink">
                <Mail className="h-4 w-4 text-primary" />
                <h3 className="text-sm">Confirmation Email</h3>
              </div>
              <span
                className={cn(
                  "text-[10px] font-bold uppercase rounded-full px-2 py-0.5",
                  order.lastEmailStatus === "sent"
                    ? "bg-green-100 text-green-800"
                    : order.lastEmailStatus === "failed"
                    ? "bg-red-100 text-red-800"
                    : "bg-canvas border text-muted"
                )}
              >
                {order.lastEmailStatus || "not sent"}
              </span>
            </div>

            <p className="text-xs text-muted">
              Recipient: <span className="font-mono text-ink">{order.email}</span>
            </p>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleResendEmail}
              disabled={actionLoading}
              className="w-full rounded-xl border-line hover:border-primary text-xs h-9"
            >
              <Send className="h-3.5 w-3.5 mr-1.5 text-primary" />
              Resend Confirmation Email
            </Button>
          </div>
        </div>
      </div>

      {/* Sticky Bottom Action Bar for Mobile (<768px) */}
      <div className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-between border-t border-line bg-surface/95 backdrop-blur-md p-3 md:hidden shadow-luxury">
        <div>
          <span className="text-[10px] text-muted block uppercase tracking-wider">To Collect</span>
          <span className="font-bold text-ink text-sm">{formatPrice(order.amountDue)}</span>
        </div>
        <div className="flex items-center gap-2">
          {whatsappUrl && (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="p-2 text-green-600 bg-green-50 rounded-xl border border-green-200"
              aria-label="WhatsApp"
            >
              <MessageCircle className="h-4 w-4" />
            </a>
          )}
          <a
            href={`tel:${order.phone}`}
            className="p-2 text-ink/70 bg-canvas rounded-xl border border-line"
            aria-label="Call"
          >
            <Phone className="h-4 w-4" />
          </a>
          {nextStatus && (
            <Button
              size="sm"
              onClick={() => updateStatus(nextStatus)}
              disabled={actionLoading}
              className="rounded-xl bg-primary text-white text-xs px-3 h-8"
            >
              {nextStatus}
            </Button>
          )}
        </div>
      </div>

      {/* Cancel Order Confirmation Dialog */}
      <Dialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
        <DialogContent className="rounded-2xl border-line bg-surface max-w-md">
          <DialogHeader>
            <DialogTitle className="text-ink">Cancel this order?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted">
            Cancelling order #{order.orderNumber} will return all reserved inventory items and bundle components back to active stock.
          </p>
          <div className="flex justify-end gap-2 mt-4">
            <Button variant="ghost" onClick={() => setCancelDialogOpen(false)}>
              Keep Order
            </Button>
            <Button
              variant="destructive"
              onClick={() => updateStatus("CANCELLED")}
              disabled={actionLoading}
            >
              Confirm Cancellation
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Mark Payment Dialog */}
      <Dialog open={paymentDialogOpen} onOpenChange={setPaymentDialogOpen}>
        <DialogContent className="rounded-2xl border-line bg-surface max-w-md">
          <DialogHeader>
            <DialogTitle className="text-ink">Mark Cash Collected</DialogTitle>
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
