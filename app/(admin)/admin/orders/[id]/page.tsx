"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { OrderStatusBadge } from "@/components/admin/OrderStatusBadge";
import { formatPrice } from "@/lib/utils";
import { amountDue, hasShippingFee } from "@/lib/store-policy";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import { parseBundleSnapshot } from "@/lib/bundle";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { OrderStatus } from "@/lib/validations";

interface OrderDetail {
  id: string;
  orderNumber: string;
  status: OrderStatus;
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
  createdAt: string;
  items: Array<{
    name: string;
    size: string | null;
    quantity: number;
    price: number;
    bundleItemsSnapshot?: string | null;
  }>;
}

export default function OrderDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [feeInput, setFeeInput] = useState("");
  const [savingFee, setSavingFee] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  // Status change waiting for the admin's confirmation (cancel / reopen).
  const [pendingStatus, setPendingStatus] = useState<OrderStatus | null>(null);

  useEffect(() => {
    let ignore = false;
    setLoadError(null);
    fetch(`/api/admin/orders/${params.id}`)
      .then(async (r) => {
        const data = await r.json().catch(() => ({}));
        if (!r.ok) {
          throw new Error(
            r.status === 404 ? "Order not found." : data.error || "Failed to load order"
          );
        }
        return data as OrderDetail;
      })
      .then((data) => {
        if (ignore) return;
        setOrder(data);
        setFeeInput(
          data.shippingFee !== null && data.shippingFee !== undefined
            ? String(data.shippingFee)
            : ""
        );
      })
      .catch((e: Error) => {
        if (!ignore) setLoadError(e.message || "Failed to load order");
      });
    return () => {
      ignore = true;
    };
  }, [params.id, reloadKey]);

  const updateStatus = async (status: OrderStatus) => {
    if (updatingStatus) return;
    setUpdatingStatus(true);
    try {
      const res = await fetch(`/api/admin/orders/${params.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        // 409 / 422 carry a human-readable reason (stock, concurrent edit, delivered...).
        toast.error(data.error || "Failed to update status");
        return;
      }
      setOrder((prev) => (prev ? { ...prev, status: data.status } : prev));
      toast.success(
        status === "CANCELLED"
          ? "Order cancelled and items returned to stock"
          : "Status updated"
      );
      router.refresh();
    } catch {
      toast.error("Network error — status was not changed");
    } finally {
      setUpdatingStatus(false);
    }
  };

  // Cancelling and reopening move stock, so they need an explicit confirmation.
  const requestStatusChange = (status: OrderStatus) => {
    if (!order || status === order.status) return;
    if (status === "CANCELLED" || order.status === "CANCELLED") {
      setPendingStatus(status);
    } else {
      void updateStatus(status);
    }
  };

  const confirmStatusChange = () => {
    const status = pendingStatus;
    setPendingStatus(null);
    if (status) void updateStatus(status);
  };

  // Empty input clears the fee ("to be confirmed"); otherwise it must be a number >= 0.
  const saveShippingFee = async () => {
    const trimmed = feeInput.trim();
    const fee = trimmed === "" ? null : Number(trimmed);
    if (fee !== null && (!Number.isFinite(fee) || fee < 0)) {
      toast.error("Enter a valid delivery fee (0 or more)");
      return;
    }
    setSavingFee(true);
    try {
      const res = await fetch(`/api/admin/orders/${params.id}/shipping`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ shippingFee: fee }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error || "Failed to save delivery fee");
        return;
      }
      setOrder((prev) => (prev ? { ...prev, shippingFee: data.shippingFee } : prev));
      toast.success(fee === null ? "Delivery fee cleared" : "Delivery fee saved");
    } catch {
      toast.error("Network error — delivery fee was not saved");
    } finally {
      setSavingFee(false);
    }
  };

  if (loadError) {
    return (
      <div className="rounded-2xl border border-stone-200 bg-white p-8 text-center shadow-sm">
        <p className="text-red-600">{loadError}</p>
        <div className="mt-4 flex justify-center gap-2">
          <Button variant="outline" onClick={() => router.push("/admin/orders")}>
            Back to orders
          </Button>
          <Button onClick={() => setReloadKey((k) => k + 1)}>Retry</Button>
        </div>
      </div>
    );
  }

  if (!order) {
    return <div className="animate-pulse h-96 bg-gray-200 rounded-lg" />;
  }

  // Customer phones are stored as 01XXXXXXXXX; wa.me needs the country code.
  const whatsappUrl = buildWhatsAppUrl(
    order.phone,
    `Hello ${order.firstName}, regarding your order ${order.orderNumber}...`
  );
  const reopening = order.status === "CANCELLED";

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        {whatsappUrl && (
          <Button variant="outline" asChild className="w-full sm:w-auto">
            <a href={whatsappUrl} target="_blank" rel="noopener noreferrer">
              WhatsApp Customer
            </a>
          </Button>
        )}
        <Button variant="outline" onClick={() => window.print()} className="w-full sm:w-auto">
          Print Order
        </Button>
      </div>

      <div className="print-only mb-8">
        <h1 className="text-2xl font-bold">Order Invoice</h1>
        <p>{order.orderNumber}</p>
        <p>{new Date(order.createdAt).toLocaleString()}</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Order Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p><strong>Order #:</strong> {order.orderNumber}</p>
            <p><strong>Date:</strong> {new Date(order.createdAt).toLocaleString()}</p>
            <div className="flex items-center gap-2">
              <strong>Status:</strong>
              <OrderStatusBadge status={order.status} />
            </div>
            <div className="no-print pt-2">
              <Select
                value={order.status}
                onValueChange={(v) => requestStatusChange(v as OrderStatus)}
                disabled={updatingStatus}
              >
                <SelectTrigger className="w-full sm:w-48">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"].map(
                    (s) => (
                      <SelectItem key={s} value={s}>{s}</SelectItem>
                    )
                  )}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Customer</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 text-sm">
            <p>{order.firstName} {order.lastName}</p>
            <p>{order.email}</p>
            <p>{order.phone}</p>
            <p>{order.address}</p>
            <p>{order.city}, {order.governorate}</p>
            {order.notes && <p className="pt-2"><strong>Notes:</strong> {order.notes}</p>}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Items</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Product</TableHead>
                <TableHead>Qty</TableHead>
                <TableHead>Unit Price</TableHead>
                <TableHead>Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {order.items.map((item, i) => {
                const snapshot = item.bundleItemsSnapshot
                  ? parseBundleSnapshot(item.bundleItemsSnapshot)
                  : null;

                return (
                  <TableRow key={i}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-black">{item.name}</span>
                        {item.size && <span className="text-stone-400">({item.size})</span>}
                        {snapshot && (
                          <span className="rounded-full bg-gold/15 px-2 py-0.5 text-[10px] font-bold text-brown uppercase">
                            Bundle
                          </span>
                        )}
                      </div>

                      {snapshot && snapshot.length > 0 && (() => {
                        const regularTotal = snapshot.reduce((sum, c) => sum + c.regularPrice * c.quantity, 0);
                        const bundleTotal = snapshot.reduce((sum, c) => sum + c.effectiveUnitPrice * c.quantity, 0);
                        const savingsAmount = regularTotal - bundleTotal;
                        const savingsPercent = regularTotal > 0 ? Math.round((savingsAmount / regularTotal) * 100) : 0;

                        return (
                          <div className="mt-2 rounded-lg border border-cream-dark bg-cream/30 p-2.5 text-xs text-black/70 space-y-1">
                            <p className="font-semibold text-black/90">Bundle Components:</p>
                            {snapshot.map((comp, cIdx) => (
                              <div key={cIdx} className="flex justify-between text-[11px] pl-2 border-l border-gold/40">
                                <span>
                                  {comp.quantity * item.quantity}× {comp.name}
                                  {comp.size ? ` (${comp.size})` : ""}
                                </span>
                                <span className="font-mono text-black/80">
                                  {formatPrice(comp.effectiveUnitPrice)} each
                                </span>
                              </div>
                            ))}
                            {savingsAmount > 0 && (
                              <p className="text-[11px] text-green-700 font-medium pt-1">
                                Bundle savings: {formatPrice(savingsAmount * item.quantity)} ({savingsPercent}%)
                              </p>
                            )}
                          </div>
                        );
                      })()}
                    </TableCell>
                    <TableCell className="align-top pt-3.5">{item.quantity}</TableCell>
                    <TableCell className="align-top pt-3.5">{formatPrice(item.price)}</TableCell>
                    <TableCell className="align-top pt-3.5 font-medium">{formatPrice(item.price * item.quantity)}</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
          </div>
          <div className="mt-4 space-y-1 text-right text-sm">
            <p>Subtotal: {formatPrice(order.subtotal)}</p>
            {order.discount > 0 && <p>Discount: -{formatPrice(order.discount)}</p>}
            <p>Items total: {formatPrice(order.total)}</p>
            <p>
              Delivery fee:{" "}
              {hasShippingFee(order) ? (
                formatPrice(order.shippingFee as number)
              ) : (
                <span className="text-amber-600">not set yet</span>
              )}
            </p>
            <p className="text-lg font-semibold">
              To collect on delivery (COD): {formatPrice(amountDue(order))}
            </p>
            {!hasShippingFee(order) && (
              <p className="text-xs text-amber-600">
                The delivery fee is not included yet — set it below.
              </p>
            )}
          </div>

          {order.status !== "CANCELLED" && (
            <div className="no-print mt-6 border-t pt-4">
              <label htmlFor="shipping-fee" className="text-sm font-medium">
                Delivery fee
              </label>
              <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center">
                <Input
                  id="shipping-fee"
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step="0.01"
                  value={feeInput}
                  onChange={(e) => setFeeInput(e.target.value)}
                  placeholder="e.g. 60"
                  className="w-full sm:w-48"
                />
                <Button onClick={saveShippingFee} disabled={savingFee} className="w-full sm:w-auto">
                  {savingFee ? "Saving..." : "Save delivery fee"}
                </Button>
              </div>
              <p className="mt-1 text-xs text-stone-500">
                Leave empty to mark it as &quot;to be confirmed&quot;. The customer sees it on the order tracking page.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog
        open={pendingStatus !== null}
        onOpenChange={(open) => {
          if (!open) setPendingStatus(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {reopening ? "Reopen this order?" : "Cancel this order?"}
            </DialogTitle>
          </DialogHeader>
          <p className="text-sm text-stone-600">
            {reopening
              ? `Order ${order.orderNumber} will be set to ${pendingStatus}, and its items will be taken from stock again. This fails if there isn't enough stock left.`
              : `Order ${order.orderNumber} will be cancelled and its items will be returned to stock.`}
          </p>
          <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="outline" onClick={() => setPendingStatus(null)}>
              Keep as is
            </Button>
            <Button
              onClick={confirmStatusChange}
              className={reopening ? "" : "bg-red-600 text-white hover:bg-red-700"}
            >
              {reopening ? "Reopen order" : "Cancel order"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
