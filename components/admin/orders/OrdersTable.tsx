"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import {
  Copy,
  Check,
  Phone,
  MessageCircle,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  Clock,
  Package,
} from "lucide-react";
import { OrderStatusBadge } from "@/components/admin/OrderStatusBadge";
import { formatPrice } from "@/lib/utils";
import { formatStoreDateTime, formatRelativeTime } from "@/lib/time";
import { buildWhatsAppOrderLink } from "@/lib/whatsapp-message";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import type { OrderStatus } from "@/lib/order-transitions";

export interface EnrichedOrder {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  confirmationStatus: "NOT_CONTACTED" | "NO_ANSWER" | "CONFIRMED";
  paymentStatus: "PENDING" | "COLLECTED";
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  governorate: string;
  city: string;
  address: string;
  subtotal: number;
  discount: number;
  total: number;
  shippingFee: number | null;
  amountDue: number;
  shippingFeeMissing: boolean;
  isPendingLong: boolean;
  itemsCount: number;
  itemsPreview: string;
  items: Array<{
    name: string;
    size?: string | null;
    quantity: number;
    price: number;
  }>;
  createdAt: string;
}

interface OrdersTableProps {
  orders: EnrichedOrder[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export function OrdersTable({
  orders,
  page,
  limit,
  total,
  totalPages,
}: OrdersTableProps) {
  const router = useRouter();
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);

  const copyOrderNumber = (orderNumber: string, id: string) => {
    navigator.clipboard.writeText(orderNumber);
    setCopiedId(id);
    toast.success(`Copied ${orderNumber}`);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleQuickConfirm = async (orderId: string) => {
    setConfirmingId(orderId);
    try {
      const res = await fetch(`/api/admin/orders/${orderId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "CONFIRMED" }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || "Failed to confirm order");
      }
      toast.success("Order confirmed!");
      router.refresh();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Confirmation failed");
    } finally {
      setConfirmingId(null);
    }
  };

  if (orders.length === 0) {
    return (
      <div className="rounded-2xl border border-line bg-surface p-12 text-center shadow-luxury-sm">
        <Package className="mx-auto h-12 w-12 text-muted/40 mb-3" />
        <h3 className="font-sans text-lg font-bold text-ink">No orders found</h3>
        <p className="mt-1 text-sm text-muted">
          No orders match the current filter criteria. Try clearing your search or status tabs.
        </p>
        <Button
          onClick={() => router.push("/admin/orders")}
          variant="outline"
          size="sm"
          className="mt-4 rounded-xl border-line"
        >
          Reset Filters
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Desktop Table View */}
      <div className="hidden md:block overflow-hidden rounded-2xl border border-line bg-surface shadow-luxury-sm">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="border-b border-line bg-blush/20 hover:bg-blush/20">
                <TableHead className="py-3.5 font-semibold text-ink">Order & Time</TableHead>
                <TableHead className="py-3.5 font-semibold text-ink">Customer</TableHead>
                <TableHead className="py-3.5 font-semibold text-ink">Destination</TableHead>
                <TableHead className="py-3.5 font-semibold text-ink">Items</TableHead>
                <TableHead className="py-3.5 font-semibold text-ink">Amount to Collect</TableHead>
                <TableHead className="py-3.5 font-semibold text-ink">Status</TableHead>
                <TableHead className="py-3.5 text-right font-semibold text-ink">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {orders.map((order) => {
                const isCopied = copiedId === order.id;
                const isConfirming = confirmingId === order.id;
                const exactEgyptTime = formatStoreDateTime(order.createdAt);
                const relativeTime = formatRelativeTime(order.createdAt);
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

                return (
                  <TableRow
                    key={order.id}
                    className={cn(
                      "transition-colors border-b border-line/60 hover:bg-blush/10",
                      order.isPendingLong && "bg-amber-500/5 hover:bg-amber-500/10 border-l-4 border-l-amber-500"
                    )}
                  >
                    {/* Order & Time */}
                    <TableCell className="py-4">
                      <div className="flex items-center gap-1.5 font-semibold text-primary">
                        <Link
                          href={`/admin/orders/${order.id}`}
                          className="hover:underline font-mono text-sm tracking-tight"
                        >
                          {order.orderNumber}
                        </Link>
                        <button
                          type="button"
                          onClick={() => copyOrderNumber(order.orderNumber, order.id)}
                          className="p-1 text-muted hover:text-primary rounded"
                          title="Copy order number"
                          aria-label="Copy order number"
                        >
                          {isCopied ? (
                            <Check className="h-3.5 w-3.5 text-green-600" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                      <div
                        className="text-xs text-muted flex items-center gap-1 mt-0.5 cursor-help"
                        title={`Exact Egypt Time: ${exactEgyptTime}`}
                      >
                        <Clock className="h-3 w-3 text-muted/70" />
                        <span>{relativeTime}</span>
                        {order.isPendingLong && (
                          <span className="ml-1 inline-flex items-center text-[10px] font-bold text-amber-700 bg-amber-100 px-1.5 py-0.2 rounded">
                            &gt;30m
                          </span>
                        )}
                      </div>
                    </TableCell>

                    {/* Customer */}
                    <TableCell className="py-4">
                      <p className="font-medium text-ink text-sm">
                        {order.firstName} {order.lastName}
                      </p>
                      <a
                        href={`tel:${order.phone}`}
                        className="text-xs text-muted hover:text-primary flex items-center gap-1 mt-0.5"
                      >
                        <Phone className="h-3 w-3" />
                        <span>{order.phone}</span>
                      </a>
                    </TableCell>

                    {/* Destination */}
                    <TableCell className="py-4">
                      <p className="text-sm font-medium text-ink">{order.governorate}</p>
                      <p className="text-xs text-muted truncate max-w-[140px]">{order.city}</p>
                    </TableCell>

                    {/* Items */}
                    <TableCell className="py-4">
                      <div className="text-sm text-ink font-medium">
                        {order.itemsCount} item{order.itemsCount !== 1 ? "s" : ""}
                      </div>
                      <p className="text-xs text-muted truncate max-w-[180px]" title={order.itemsPreview}>
                        {order.itemsPreview}
                      </p>
                    </TableCell>

                    {/* Amount to Collect */}
                    <TableCell className="py-4">
                      <div className="flex items-center gap-1.5">
                        <span className="font-semibold text-ink text-sm">
                          {formatPrice(order.amountDue)}
                        </span>
                        {order.shippingFeeMissing && (
                          <span
                            className="inline-flex text-amber-600 cursor-help"
                            title="Delivery fee not yet recorded for this order"
                          >
                            <AlertTriangle className="h-4 w-4" />
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-muted">
                        {order.shippingFeeMissing ? "Fee pending" : "Includes delivery"}
                      </span>
                    </TableCell>

                    {/* Status */}
                    <TableCell className="py-4">
                      <div className="space-y-1">
                        <OrderStatusBadge status={order.status} />
                        {order.confirmationStatus === "CONFIRMED" && (
                          <div className="flex items-center gap-1 text-[11px] font-medium text-green-700">
                            <CheckCircle2 className="h-3 w-3" />
                            <span>Confirmed</span>
                          </div>
                        )}
                      </div>
                    </TableCell>

                    {/* Actions */}
                    <TableCell className="py-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {/* One-click Confirm for pending */}
                        {order.status === "PENDING" && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => handleQuickConfirm(order.id)}
                            disabled={isConfirming}
                            className="h-8 px-2.5 text-xs rounded-xl bg-green-50 text-green-700 border-green-200 hover:bg-green-100"
                          >
                            {isConfirming ? "..." : "Confirm"}
                          </Button>
                        )}

                        {/* Call button */}
                        <a
                          href={`tel:${order.phone}`}
                          className="p-2 text-muted hover:text-primary hover:bg-blush/30 rounded-xl border border-line"
                          title="Call customer"
                          aria-label={`Call ${order.firstName}`}
                        >
                          <Phone className="h-3.5 w-3.5" />
                        </a>

                        {/* WhatsApp button */}
                        {whatsappUrl && (
                          <a
                            href={whatsappUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-2 text-green-600 hover:bg-green-50 rounded-xl border border-green-200"
                            title="Message customer on WhatsApp"
                            aria-label={`WhatsApp ${order.firstName}`}
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                          </a>
                        )}

                        {/* Open order page */}
                        <Link
                          href={`/admin/orders/${order.id}`}
                          className="p-2 text-ink/70 hover:text-primary hover:bg-blush/30 rounded-xl border border-line"
                          title="View order details"
                          aria-label={`View order ${order.orderNumber}`}
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Mobile Cards View (<768px) */}
      <div className="space-y-3 md:hidden">
        {orders.map((order) => {
          const isCopied = copiedId === order.id;
          const isConfirming = confirmingId === order.id;
          const relativeTime = formatRelativeTime(order.createdAt);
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

          return (
            <div
              key={order.id}
              className={cn(
                "rounded-2xl border border-line bg-surface p-4 shadow-luxury-sm space-y-3",
                order.isPendingLong && "border-amber-400 bg-amber-500/5"
              )}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="font-mono text-sm font-bold text-primary">
                    {order.orderNumber}
                  </span>
                  <button
                    type="button"
                    onClick={() => copyOrderNumber(order.orderNumber, order.id)}
                    className="p-1 text-muted hover:text-primary"
                    aria-label="Copy order number"
                  >
                    {isCopied ? <Check className="h-3.5 w-3.5 text-green-600" /> : <Copy className="h-3.5 w-3.5" />}
                  </button>
                </div>
                <OrderStatusBadge status={order.status} />
              </div>

              <div className="flex items-center justify-between text-xs text-muted">
                <span>{order.firstName} {order.lastName}</span>
                <span>{relativeTime}</span>
              </div>

              <div className="flex items-center justify-between text-xs text-muted">
                <span>{order.governorate}, {order.city}</span>
                <span>{order.itemsCount} items</span>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-line/60">
                <div>
                  <span className="text-xs text-muted block">To collect:</span>
                  <span className="text-base font-bold text-ink">{formatPrice(order.amountDue)}</span>
                  {order.shippingFeeMissing && (
                    <span className="text-[11px] text-amber-600 ml-1.5 font-medium">(Fee pending)</span>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  {order.status === "PENDING" && (
                    <Button
                      size="sm"
                      onClick={() => handleQuickConfirm(order.id)}
                      disabled={isConfirming}
                      className="h-8 px-3 rounded-xl bg-green-600 text-white hover:bg-green-700 text-xs"
                    >
                      {isConfirming ? "..." : "Confirm"}
                    </Button>
                  )}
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
                  <Button asChild size="sm" variant="outline" className="h-8 rounded-xl border-line">
                    <Link href={`/admin/orders/${order.id}`}>View</Link>
                  </Button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Pagination controls */}
      {totalPages > 1 && (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-2">
          <p className="text-xs text-muted">
            Showing {(page - 1) * limit + 1}–{Math.min(page * limit, total)} of {total} orders
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => {
                const params = new URLSearchParams(window.location.search);
                params.set("page", String(page - 1));
                router.push(`${window.location.pathname}?${params.toString()}`);
              }}
              className="rounded-xl border-line"
            >
              Previous
            </Button>
            <span className="text-xs font-medium text-ink px-2">
              Page {page} of {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => {
                const params = new URLSearchParams(window.location.search);
                params.set("page", String(page + 1));
                router.push(`${window.location.pathname}?${params.toString()}`);
              }}
              className="rounded-xl border-line"
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
