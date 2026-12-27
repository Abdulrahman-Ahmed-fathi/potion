"use client";

import { User, Phone, MessageCircle, MapPin, Copy, Check, ExternalLink, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatStoreDateTime } from "@/lib/time";
import type { OrderDetail } from "./types";
import { useAdminLocale } from "@/components/admin/AdminLocaleProvider";

interface OrderCustomerCardProps {
  order: OrderDetail;
  whatsappUrl: string;
  mapsUrl: string;
  copiedAddress: boolean;
  actionLoading: boolean;
  onCopyAddress: () => void;
  onResendEmail: () => void;
}

export function OrderCustomerCard({
  order,
  whatsappUrl,
  mapsUrl,
  copiedAddress,
  actionLoading,
  onCopyAddress,
  onResendEmail,
}: OrderCustomerCardProps) {
  const { t } = useAdminLocale();
  return (
    <div className="rounded-2xl border border-line bg-surface p-6 shadow-luxury-sm space-y-4">
      <h3 className="font-sans text-base font-semibold text-primary flex items-center gap-2">
        <User className="h-5 w-5" />
        {t("admin.crud.customerDetails")}
      </h3>

      <div className="space-y-3 text-sm">
        <div>
          <p className="text-xs font-semibold text-muted">{t("admin.crud.customer")}</p>
          <p className="font-bold text-ink text-base">
            {order.firstName} {order.lastName}
          </p>
        </div>

        <div>
          <p className="text-xs font-semibold text-muted">{t("admin.crud.phone")}</p>
          <div className="flex items-center justify-between gap-2 mt-0.5">
            <a
              href={`tel:${order.phone}`}
              className="font-mono font-bold text-primary hover:underline text-base"
              dir="ltr"
            >
              {order.phone}
            </a>
            <div className="flex gap-1.5">
              <Button
                size="sm"
                variant="outline"
                asChild
                className="h-8 px-2 rounded-lg border-line text-emerald-700 hover:bg-emerald-50"
                title={t("admin.ui.openWhatsappTitle")}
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
                title={t("admin.ui.callPhoneTitle")}
              >
                <a href={`tel:${order.phone}`}>
                  <Phone className="h-4 w-4" />
                </a>
              </Button>
            </div>
          </div>
        </div>

        <div>
          <p className="text-xs font-semibold text-muted">{t("admin.crud.email")}</p>
          <div className="flex items-center justify-between gap-2 mt-0.5">
            <a
              href={`mailto:${order.email}`}
              className="text-xs text-ink hover:underline truncate"
              dir="ltr"
            >
              {order.email}
            </a>
            <Button
              size="sm"
              variant="outline"
              onClick={onResendEmail}
              disabled={actionLoading}
              className="h-6 px-2 rounded border-line text-caption"
              title={t("admin.ui.resendEmailTitle")}
            >
              Resend
            </Button>
          </div>
          {order.lastEmailStatus && (
            <p className="text-muted mt-1 text-caption">
              Last email status: <span className="font-medium">{order.lastEmailStatus}</span>
            </p>
          )}
        </div>

        <div className="border-t border-line/60 pt-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-muted">{t("admin.crud.shippingAddressLabel")}</p>
            <Button
              variant="ghost"
              size="sm"
              onClick={onCopyAddress}
              className="h-6 px-1.5 text-xs text-muted hover:text-ink"
            >
              {copiedAddress ? (
                <Check className="h-3 w-3 text-green-600 me-1" />
              ) : (
                <Copy className="h-3 w-3 me-1" />
              )}
              Copy
            </Button>
          </div>
          <p className="text-sm font-medium text-ink mt-1">{order.address}</p>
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
              <ExternalLink className="h-3 w-3 ms-0.5" />
            </a>
          </div>
        </div>

        {(order.courierName || order.trackingNumber || order.shippedAt) && (
          <div className="border-t border-line/60 pt-3 space-y-1">
            <p className="text-xs font-semibold text-muted flex items-center gap-1.5">
              <Truck className="h-3.5 w-3.5 text-primary" />
              Courier & Tracking
            </p>
            {order.courierName && (
              <p className="text-xs text-ink">
                <span className="text-muted">Courier:</span> {order.courierName}
              </p>
            )}
            {order.trackingNumber && (
              <p className="text-xs text-ink font-mono" dir="ltr">
                <span className="text-muted font-sans">Tracking:</span> {order.trackingNumber}
              </p>
            )}
            {order.shippedAt && (
              <p className="text-xs text-muted">
                Shipped: {formatStoreDateTime(order.shippedAt)}
              </p>
            )}
          </div>
        )}

        {order.notes && (
          <div className="border-t border-line/60 pt-3">
            <p className="text-xs font-semibold text-muted">{t("admin.crud.customerOrderNotes")}</p>
            <p className="text-xs text-ink bg-canvas p-2.5 rounded-lg border border-line mt-1 whitespace-pre-wrap">
              {order.notes}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
