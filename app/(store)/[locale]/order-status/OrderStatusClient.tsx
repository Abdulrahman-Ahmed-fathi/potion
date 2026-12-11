"use client";

import { useState, useEffect, useCallback } from "react";
import { Link } from "@/i18n/routing";
import { useSearchParams } from "next/navigation";
import toast from "react-hot-toast";
import { OrderTimeline } from "@/components/store/OrderTimeline";
import { OrderStatusBadge } from "@/components/admin/OrderStatusBadge";
import { formatPrice } from "@/lib/utils";
import { PolicyNote } from "@/components/store/PolicyNote";
import { amountDue, hasShippingFee, SHIPPING_PENDING_LABEL } from "@/lib/store-policy";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { parseBundleSnapshot } from "@/lib/bundle";
import type { OrderStatus } from "@/lib/validations";
import { useLocale } from "next-intl";
import { localized } from "@/lib/i18n-content";
import { storeCopy } from "@/lib/store-copy";
import { localizedStoreError } from "@/lib/store-copy";

interface OrderLookupResult {
  orderNumber: string;
  status: OrderStatus;
  total: number;
  shippingFee: number | null;
  courierName: string | null;
  trackingNumber: string | null;
  shippedAt: string | null;
  createdAt: string;
  items: {
    name: string;
    nameAr?: string | null;
    size: string | null;
    quantity: number;
    price: number;
    bundleItemsSnapshot?: string | null;
  }[];
}

export default function OrderStatusClient() {
  const locale = useLocale();
  const ar = locale === "ar";
  const t = (key: Parameters<typeof storeCopy>[1]) => storeCopy(locale, key);
  const searchParams = useSearchParams();
  const prefilled = searchParams.get("order") || "";
  const token = searchParams.get("t") || "";
  const [orderNumber, setOrderNumber] = useState(prefilled);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [order, setOrder] = useState<OrderLookupResult | null>(null);

  const lookup = useCallback(async (value: string, authToken?: string) => {
    if (!value.trim()) return;
    setLoading(true);
    setOrder(null);
    setErrorMsg(null);
    try {
      const endpoint = authToken
        ? `/api/orders/receipt?order=${encodeURIComponent(value.trim())}&t=${encodeURIComponent(authToken)}`
        : `/api/orders/lookup?orderNumber=${encodeURIComponent(value.trim())}`;
      const res = await fetch(endpoint);
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || "We could not find that order.";
        setErrorMsg(localizedStoreError(locale, msg));
        toast.error(localizedStoreError(locale, msg));
        return;
      }
      setOrder({
        orderNumber: data.orderNumber,
        status: data.status,
        total: data.total ?? data.subtotal,
        shippingFee: data.deliveryFee ?? data.shippingFee,
        courierName: data.courierName ?? null,
        trackingNumber: data.trackingNumber ?? null,
        shippedAt: data.shippedAt ?? null,
        createdAt: data.createdAt,
        items: data.items || [],
      });
    } catch {
      const msg = "Something went wrong. Please try again.";
      setErrorMsg(localizedStoreError(locale, msg));
      toast.error(localizedStoreError(locale, msg));
    } finally {
      setLoading(false);
    }
  }, [locale]);

  // Auto-lookup when arriving with ?order=... in the URL (e.g. from the confirmation email)
  useEffect(() => {
    if (prefilled) {
      lookup(prefilled, token || undefined);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefilled, token]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    lookup(orderNumber);
  };

  return (
    <div className="mx-auto max-w-container px-4 py-16 lg:px-8 lg:py-24">
      <div className="mx-auto max-w-lg text-center">
        <h1 className="font-body text-4xl md:text-5xl">{t("trackYourOrder")}</h1>
        <p className="mt-4 text-black/60">{ar ? "أدخل رقم طلبك لمتابعة أحدث حالة له." : "Enter your order number to check the latest status."}</p>
      </div>

      <form onSubmit={handleSubmit} className="mx-auto mt-10 max-w-md space-y-4">
        <div>
          <Label htmlFor="orderNumber">{t("orderNumber")}</Label>
          <Input
            id="orderNumber"
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            placeholder="ORD-20260101-0001-ABC"
            dir="ltr"
            className="mt-1"
          />
        </div>
        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? (ar ? "جارٍ التحميل..." : "Loading...") : t("trackOrder")}
        </Button>
      </form>

      {loading && (
        <div className="mx-auto mt-12 max-w-lg rounded-2xl border border-line bg-white p-8 shadow-luxury-sm animate-pulse space-y-4">
          <div className="flex items-center justify-between">
            <div className="h-6 w-32 bg-blush/40 rounded" />
            <div className="h-6 w-20 bg-blush/40 rounded-full" />
          </div>
          <div className="h-4 w-24 bg-blush/30 rounded" />
          <div className="h-16 w-full bg-blush/20 rounded mt-6" />
          <div className="h-24 w-full bg-blush/10 rounded mt-4" />
        </div>
      )}

      {errorMsg && !loading && (
        <div className="mx-auto mt-12 max-w-lg rounded-2xl border border-primary/20 bg-blush/20 p-6 text-center text-sm text-ink">
          <p className="font-semibold text-primary">{errorMsg}</p>
          <p className="mt-1 text-muted">{ar ? "تحقق من رقم الطلب أو راجع رسالة تأكيد الطلب." : "Double-check the order number or check your confirmation email."}</p>
        </div>
      )}

      {order && !loading && (
        <div className="mx-auto mt-12 max-w-lg rounded-2xl border border-line bg-white p-8 shadow-luxury-sm">
          <div className="flex items-center justify-between">
            <p className="font-body text-2xl text-primary">{order.orderNumber}</p>
            <OrderStatusBadge status={order.status} locale={locale} />
          </div>
          <p className="mt-2 text-sm text-muted">
            {new Date(order.createdAt).toLocaleDateString()}
          </p>
          <OrderTimeline status={order.status} />
          {(order.courierName || order.trackingNumber || order.shippedAt) && (
            <div className="mt-6 rounded-xl border border-line bg-canvas/60 p-4 text-xs space-y-1">
              <p className="font-semibold text-primary">{ar ? "شركة الشحن والتتبع" : "Courier &amp; Tracking"}</p>
              {order.courierName && (
                <p className="text-ink">
                  <span className="text-muted">{ar ? "شركة الشحن:" : "Courier:"}</span> {order.courierName}
                </p>
              )}
              {order.trackingNumber && (
                <p className="text-ink font-mono" dir="ltr">
                  <span className="text-muted font-sans">{ar ? "رقم التتبع:" : "Tracking Number:"}</span> {order.trackingNumber}
                </p>
              )}
              {order.shippedAt && (
                <p className="text-muted">
                  {ar ? "تاريخ الشحن:" : "Shipped:"} {new Date(order.shippedAt).toLocaleString(ar ? "ar-EG" : "en")}
                </p>
              )}
            </div>
          )}
          <ul className="mt-8 space-y-3 border-t border-line pt-6 text-sm">
            {order.items.map((item, i) => {
              const snapshot = item.bundleItemsSnapshot
                ? parseBundleSnapshot(item.bundleItemsSnapshot)
                : null;

              return (
                <li key={i} className="border-b border-line/50 pb-2.5 last:border-0 last:pb-0">
                  <div className="flex justify-between">
                    <span>
                      {localized(item, "name", locale)}
                      {item.size && ` (${item.size})`} × {item.quantity}
                      {snapshot && (
                        <span className="ms-2 rounded-full bg-primary/15 px-1.5 py-0.5 text-[10px] font-bold text-primary uppercase">
                          {ar ? "باقة" : "Bundle"}
                        </span>
                      )}
                    </span>
                    <span className="font-medium">{formatPrice(item.price * item.quantity)}</span>
                  </div>

                  {snapshot && snapshot.length > 0 && (() => {
                    const regularTotal = snapshot.reduce((sum, c) => sum + c.regularPrice * c.quantity, 0);
                    const bundleTotal = snapshot.reduce((sum, c) => sum + c.effectiveUnitPrice * c.quantity, 0);
                    const savingsAmount = regularTotal - bundleTotal;
                    const savingsPercent = regularTotal > 0 ? Math.round((savingsAmount / regularTotal) * 100) : 0;

                    return (
                      <div className="mt-1.5 rounded-lg bg-canvas/40 p-2 text-xs text-black/70 space-y-0.5">
                        {snapshot.map((comp, cIdx) => (
                          <div key={cIdx} className="flex justify-between ps-2 border-l border-line text-[11px]">
                            <span>
                              {comp.quantity * item.quantity}× {comp.name}
                              {comp.size ? ` (${comp.size})` : ""}
                            </span>
                            <span className="font-mono text-black/70">
                              {formatPrice(comp.effectiveUnitPrice)} ea
                            </span>
                          </div>
                        ))}
                        {savingsAmount > 0 && (
                          <div className="text-[11px] text-green-700 font-medium pt-0.5">
                            {ar ? "وفرت:" : "Saved:"} {formatPrice(savingsAmount * item.quantity)} ({savingsPercent}٪)
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </li>
              );
            })}
          </ul>
          <div className="mt-4 flex justify-between text-sm">
            <span>{t("itemsTotal")}</span>
            <span>{formatPrice(order.total)}</span>
          </div>
          <div className="mt-2 flex justify-between text-sm">
            <span>{t("deliveryFee")}</span>
            <span className={hasShippingFee(order) ? "" : "text-black/60"}>
              {hasShippingFee(order) ? formatPrice(order.shippingFee as number) : SHIPPING_PENDING_LABEL}
            </span>
          </div>
          <div className="mt-4 flex justify-between border-t border-line pt-4 font-body text-xl">
            <span>{hasShippingFee(order) ? (ar ? "المبلغ عند الاستلام" : "Pay on delivery") : (ar ? "المبلغ عند الاستلام (دون رسوم التوصيل)" : "Pay on delivery (excl. delivery)")}</span>
            <span className="text-primary">{formatPrice(amountDue(order))}</span>
          </div>
          <PolicyNote className="mt-4" shippingKnown={hasShippingFee(order)} />
        </div>
      )}

      <div className="mx-auto mt-12 max-w-lg text-center">
        <p className="text-sm text-muted">{ar ? "هل ترغب في التسوق قبل تتبع طلب؟" : "Not ready to track an order yet?"}</p>
        <Button className="mt-4" asChild>
          <Link href="/products">{t("browseProducts")}</Link>
        </Button>
      </div>
    </div>
  );
}
