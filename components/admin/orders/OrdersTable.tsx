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
import { useAdminLocale } from "@/components/admin/AdminLocaleProvider";

export interface EnrichedOrder {
  locale: "ar" | "en";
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
  const { t, locale } = useAdminLocale();
  const router = useRouter();
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copyOrderNumber = (orderNumber: string, id: string) => {
    navigator.clipboard.writeText(orderNumber);
    setCopiedId(id);
    toast.success(t("admin.crud.copied", { orderNumber }));
    setTimeout(() => setCopiedId(null), 2000);
  };

  if (orders.length === 0) {
    return (
      <div className="rounded-2xl border border-line bg-surface p-12 text-center shadow-luxury-sm">
        <Package className="mx-auto h-12 w-12 text-muted/40 mb-3" />
        <h3 className="font-sans text-lg font-bold text-ink">{t("admin.crud.ordersEmpty")}</h3>
        <p className="mt-1 text-sm text-muted">
          {t("admin.crud.ordersFilterEmpty")}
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
                <TableHead className="py-3.5 font-semibold text-ink">{t("admin.crud.orderTime")}</TableHead>
                <TableHead className="py-3.5 font-semibold text-ink">{t("admin.crud.customer")}</TableHead>
                <TableHead className="py-3.5 font-semibold text-ink">{t("admin.crud.destination")}</TableHead>
                <TableHead className="py-3.5 font-semibold text-ink">{t("admin.crud.items")}</TableHead>
                <TableHead className="py-3.5 font-semibold text-ink">{t("admin.crud.amountCollect")}</TableHead>
                <TableHead className="py-3.5 font-semibold text-ink">{t("admin.crud.status")}</TableHead>
                <TableHead className="py-3.5 text-end font-semibold text-ink">{t("admin.crud.actions")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {orders.map((order) => {
                const isCopied = copiedId === order.id;
                const exactEgyptTime = formatStoreDateTime(order.createdAt);
                const relativeTime = formatRelativeTime(order.createdAt);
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

                return (
                  <TableRow
                    key={order.id}
                    className={cn(
                      "transition-colors border-b border-line/60 hover:bg-blush/10",
                      order.isPendingLong && "bg-amber-500/5 hover:bg-amber-500/10 border-s-4 border-s-amber-500"
                    )}
                  >
                    {/* Order & Time */}
                    <TableCell className="py-4">
                      <div className="flex items-center gap-1.5 font-semibold text-primary">
                        <Link
                          href={`/admin/orders/${order.id}`}
                          className="hover:underline font-mono text-sm text-heading-tight"
                        >
                          {order.orderNumber}
                        </Link>
                        <button
                          type="button"
                          onClick={() => copyOrderNumber(order.orderNumber, order.id)}
                          className="p-1 text-muted hover:text-primary rounded"
                          title={t("admin.ui.copyOrderNumber")}
                          aria-label={t("admin.ui.copyOrderNumber")}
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
                          <span className="ms-1 inline-flex items-center font-bold text-amber-700 bg-amber-100 px-1.5 py-0.2 rounded text-caption">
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
                            title={t("admin.ui.feeNotRecordedTitle")}
                          >
                            <AlertTriangle className="h-4 w-4" />
                          </span>
                        )}
                      </div>
                      <span className="text-muted text-caption">
                        {order.shippingFeeMissing ? t("admin.orders.feePending") : t("admin.orders.includesDelivery")}
                      </span>
                    </TableCell>

                    {/* Status */}
                    <TableCell className="py-4">
                      <div className="space-y-1">
                        <OrderStatusBadge status={order.status} locale={locale} />
                        {order.confirmationStatus === "CONFIRMED" && (
                          <div className="flex items-center gap-1 font-medium text-green-700 text-caption">
                            <CheckCircle2 className="h-3 w-3" />
                            <span>{t("admin.crud.confirmed")}</span>
                          </div>
                        )}
                      </div>
                    </TableCell>

                    {/* Actions */}
                    <TableCell className="py-4 text-end">
                      <div className="flex items-center justify-end gap-1.5">
                        {/* Call button */}
                        <a
                          href={`tel:${order.phone}`}
                          className="p-2 text-muted hover:text-primary hover:bg-blush/30 rounded-xl border border-line"
                          title={t("admin.ui.callCustomerTitle")}
                          aria-label={`${t("admin.ui.callAria")} ${order.firstName}`}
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
                            title={t("admin.ui.whatsappCustomerTitle")}
                            aria-label={`${t("admin.ui.whatsappAria")} ${order.firstName}`}
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                          </a>
                        )}

                        {/* Open order page */}
                        <Link
                          href={`/admin/orders/${order.id}`}
                          className="p-2 text-ink/70 hover:text-primary hover:bg-blush/30 rounded-xl border border-line"
                          title={t("admin.ui.viewOrderDetailsTitle")}
                          aria-label={`${t("admin.ui.viewOrderDetailsTitle")} ${order.orderNumber}`}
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
          const relativeTime = formatRelativeTime(order.createdAt);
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
                    aria-label={t("admin.ui.copyOrderNumber")}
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
                  <span className="text-xs text-muted block">{t("admin.crud.toCollect")}</span>
                  <span className="text-base font-bold text-ink">{formatPrice(order.amountDue)}</span>
                  {order.shippingFeeMissing && (
                    <span className="text-amber-600 ms-1.5 font-medium text-caption">(Fee pending)</span>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  {whatsappUrl && (
                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 text-green-600 bg-green-50 rounded-xl border border-green-200"
                      aria-label={t("admin.ui.whatsappAria")}
                    >
                      <MessageCircle className="h-4 w-4" />
                    </a>
                  )}
                  <a
                    href={`tel:${order.phone}`}
                    className="p-2 text-ink/70 bg-canvas rounded-xl border border-line"
                    aria-label={t("admin.ui.callAria")}
                  >
                    <Phone className="h-4 w-4" />
                  </a>
                  <Button asChild size="sm" variant="outline" className="h-8 rounded-xl border-line">
                    <Link href={`/admin/orders/${order.id}`}>{t("admin.crud.view")}</Link>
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
            {t("admin.orders.showingRange", { from: (page - 1) * limit + 1, to: Math.min(page * limit, total), total })}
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
              {t("admin.crud.previous")}
            </Button>
            <span className="text-xs font-medium text-ink px-2">
              {t("admin.crud.page", { page, totalPages })}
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
              {t("admin.crud.next")}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
