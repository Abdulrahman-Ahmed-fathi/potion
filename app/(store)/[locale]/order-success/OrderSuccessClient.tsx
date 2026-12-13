"use client";

import { useEffect, useState, useCallback } from "react";
import { Link } from "@/i18n/routing";
import { useSearchParams } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import {
  Check,
  Copy,
  PhoneCall,
  Package,
  DollarSign,
  MessageCircle,
  Truck,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatPrice } from "@/lib/utils";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import { parseBundleSnapshot } from "@/lib/bundle";
import { useLocale } from "next-intl";
import { localized } from "@/lib/i18n-content";
import { storeCopy } from "@/lib/store-copy";

interface ReceiptItem {
  id: string;
  name: string;
  nameAr?: string | null;
  size?: string | null;
  quantity: number;
  price: number;
  bundleItemsSnapshot?: string | null;
}

interface ReceiptData {
  orderNumber: string;
  status: string;
  confirmationStatus: string;
  lastEmailStatus: string | null;
  subtotal: number;
  discount: number;
  deliveryFee: number | null;
  deliveryEstimate?: string | null;
  courierName: string | null;
  trackingNumber: string | null;
  shippedAt: string | null;
  amountDue: number;
  governorate: string;
  city: string;
  maskedPhone: string;
  maskedEmail: string;
  createdAt: string;
  items: ReceiptItem[];
}

export default function OrderSuccessClient({ whatsapp }: { whatsapp?: string }) {
  const locale = useLocale();
  const ar = locale === "ar";
  const t = (key: Parameters<typeof storeCopy>[1]) => storeCopy(locale, key);
  const searchParams = useSearchParams();
  const orderNumber = searchParams.get("order") || "";
  const token = searchParams.get("t") || "";
  const shouldReduceMotion = useReducedMotion();

  const [receipt, setReceipt] = useState<ReceiptData | null>(null);
  const [loading, setLoading] = useState(Boolean(token && orderNumber));
  const [copied, setCopied] = useState(false);

  const loadReceipt = useCallback(async () => {
    if (!token || !orderNumber) return;
    try {
      setLoading(true);
      const res = await fetch(`/api/orders/receipt?order=${encodeURIComponent(orderNumber)}&t=${encodeURIComponent(token)}`);
      if (res.ok) {
        const data = await res.json();
        setReceipt(data);
      }
    } catch {
      // Receipt loading failed gracefully
    } finally {
      setLoading(false);
    }
  }, [orderNumber, token]);

  useEffect(() => {
    void loadReceipt();
  }, [loadReceipt]);

  const copyOrderNumber = () => {
    if (!orderNumber) return;
    navigator.clipboard.writeText(orderNumber);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const whatsappMessage = ar ? `مرحبًا، لدي طلب رقم ${orderNumber} وأرغب في متابعة التوصيل.` : `Hello, I placed order ${orderNumber}. I'd like to check on my delivery.`;
  const whatsappUrl = buildWhatsAppUrl(whatsapp, whatsappMessage);
  const trackingUrl = `/order-status?order=${encodeURIComponent(orderNumber)}${token ? `&t=${encodeURIComponent(token)}` : ""}`;

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 md:py-20 text-center lg:px-8">
      {/* Celebration Checkmark */}
      <motion.div
        initial={shouldReduceMotion ? { opacity: 1, scale: 1 } : { scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={shouldReduceMotion ? { duration: 0.1 } : { type: "spring", stiffness: 260, damping: 20 }}
        className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-green-100 shadow-luxury-sm"
      >
        <svg viewBox="0 0 52 52" className="h-10 w-10">
          <motion.path
            fill="none"
            stroke="#16a34a"
            strokeWidth="4"
            strokeLinecap="round"
            d="M14 27l8 8 16-16"
            initial={shouldReduceMotion ? { pathLength: 1 } : { pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          />
        </svg>
      </motion.div>

      {/* Main Heading — Order Received */}
      <h1 className="font-sans font-bold text-3xl md:text-5xl text-ink">
        {ar ? "تم استلام طلبك!" : "Order Received!"}
      </h1>

      {/* Order Number with Copy Button */}
      {orderNumber && (
        <div className="mt-4 inline-flex items-center gap-2 rounded-2xl border border-line bg-surface px-4 py-2 shadow-luxury-sm">
          <span className="text-xs uppercase tracking-wider text-muted font-medium">{t("orderNumber")}:</span>
          <span className="font-mono text-base font-bold text-primary" dir="ltr">{orderNumber}</span>
          <button
            type="button"
            onClick={copyOrderNumber}
            className="p-1 rounded-lg hover:bg-blush/40 text-muted hover:text-primary transition-colors"
            title={ar ? "نسخ رقم الطلب" : "Copy order number"}
            aria-label={ar ? "نسخ رقم الطلب" : "Copy order number"}
          >
            {copied ? <Check className="h-4 w-4 text-green-600" /> : <Copy className="h-4 w-4" />}
          </button>
        </div>
      )}

      {/* Reassuring Notification */}
      <div className="mx-auto mt-6 max-w-lg rounded-2xl border border-primary/20 bg-blush/20 p-4 text-ink">
        <p className="font-semibold text-sm md:text-base text-primary">
          {ar ? "سنتصل بك قريبًا لتأكيد طلبك وتفاصيل التوصيل." : "We will call you shortly to confirm your order and delivery details."}
        </p>
        <p className="mt-1 text-xs text-muted">
          {ar ? "يجهز فريقنا كل طلب بعناية. يرجى إبقاء هاتفك قريبًا ليتسنى لنا التواصل معك." : "Our team prepares each order with care. Please keep your phone nearby so we can reach you."}
        </p>
      </div>

      {/* "What Happens Next?" 3-Step Visual Guide */}
      <div className="mt-10 rounded-2xl border border-line bg-surface p-6 shadow-luxury-sm text-start">
        <h2 className="font-sans font-bold text-base text-ink mb-6 text-center md:text-start">
          {ar ? "ماذا سيحدث بعد ذلك؟" : "What happens next?"}
        </h2>
        <div className="grid gap-6 md:grid-cols-3">
          <div className="flex items-start gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-white font-bold text-sm">
              1
            </div>
            <div>
              <p className="font-semibold text-sm text-ink flex items-center gap-1.5">
                <PhoneCall className="h-3.5 w-3.5 text-primary" />
                {ar ? "تأكيد هاتفي" : "Phone Confirmation"}
              </p>
              <p className="mt-1 text-xs text-muted leading-relaxed">
                {ar ? "نتصل بك للتحقق من عنوانك وتأكيد المنتجات التي اخترتها." : "We call to verify your address and confirm your selected items."}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-white font-bold text-sm">
              2
            </div>
            <div>
              <p className="font-semibold text-sm text-ink flex items-center gap-1.5">
                <Package className="h-3.5 w-3.5 text-primary" />
                {ar ? "التجهيز والشحن" : "Preparation & Dispatch"}
              </p>
              <p className="mt-1 text-xs text-muted leading-relaxed">
                {ar ? "نجهز طلبك في عبواتنا المميزة ونسلمه إلى شركة الشحن." : "Your order is packaged in our luxury boxes and handed to our trusted courier."}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-white font-bold text-sm">
              3
            </div>
            <div>
              <p className="font-semibold text-sm text-ink flex items-center gap-1.5">
                <DollarSign className="h-3.5 w-3.5 text-primary" />
                {ar ? "الدفع عند الاستلام" : "Pay on Delivery"}
              </p>
              <p className="mt-1 text-xs text-muted leading-relaxed">
                {ar ? "عاين طلبك وادفع المبلغ نقدًا لمندوب التوصيل عند الاستلام." : "Inspect your package and pay the exact amount in cash directly to the courier."}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Signed Order Summary (from Token API) */}
      {loading && (
        <div className="mt-8 rounded-2xl border border-line bg-surface p-6 shadow-luxury-sm animate-pulse space-y-3">
          <div className="h-6 w-36 rounded bg-blush/30" />
          <div className="h-16 w-full rounded bg-blush/15" />
          <div className="h-8 w-full rounded bg-blush/15" />
        </div>
      )}

      {receipt && !loading && (
        <div className="mt-8 rounded-2xl border border-line bg-surface p-6 shadow-luxury-sm text-start space-y-4">
          <div className="flex items-center justify-between border-b border-line pb-3">
            <h3 className="font-sans font-bold text-base text-ink">{t("orderSummary")}</h3>
            <span className="text-xs text-muted">{ar ? "الوجهة:" : "Destination:"} {receipt.city}, {ar ? ({ Cairo: "القاهرة", Giza: "الجيزة", Alexandria: "الإسكندرية" } as Record<string, string>)[receipt.governorate] || receipt.governorate : receipt.governorate}</span>
          </div>

          {(receipt.courierName || receipt.trackingNumber || receipt.shippedAt) && (
            <div className="rounded-xl border border-line bg-canvas/60 p-3 text-xs space-y-1">
              <p className="font-semibold text-primary">{ar ? "شركة الشحن والتتبع" : "Courier & Tracking"}</p>
              {receipt.courierName && <p>{ar ? "شركة الشحن:" : "Courier:"} {receipt.courierName}</p>}
              {receipt.trackingNumber && (
                <p className="font-mono" dir="ltr">
                  {ar ? "رقم التتبع:" : "Tracking:"} {receipt.trackingNumber}
                </p>
              )}
            </div>
          )}

          <div className="divide-y divide-line/60">
            {receipt.items.map((item, idx) => {
              const snapshot = item.bundleItemsSnapshot ? parseBundleSnapshot(item.bundleItemsSnapshot) : null;
              return (
                <div key={idx} className="py-2.5 first:pt-0 last:pb-0 text-sm">
                  <div className="flex justify-between items-center">
                    <div>
                      <span className="font-medium text-ink">
                        {localized(item, "name", locale)} {item.size && `(${item.size})`}
                      </span>
                      <span className="text-muted ms-2 text-xs">× {item.quantity}</span>
                    </div>
                    <span className="font-semibold text-ink">{formatPrice(item.price * item.quantity)}</span>
                  </div>
                  {snapshot && (
                    <div className="mt-1 ps-3 border-s-2 border-primary/30 text-xs text-muted space-y-0.5">
                      {snapshot.map((comp, cIdx) => (
                        <div key={cIdx}>
                          ↳ {comp.quantity * item.quantity}× {comp.name} {comp.size && `(${comp.size})`}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="space-y-1.5 text-xs text-muted pt-3 border-t border-line">
            <div className="flex justify-between">
                <span>{t("itemsTotal")}:</span>
              <span className="font-medium text-ink">{formatPrice(receipt.subtotal)}</span>
            </div>
            {receipt.discount > 0 && (
              <div className="flex justify-between text-green-700">
                <span>{ar ? "الخصم:" : "Discount:"}</span>
                <span>-{formatPrice(receipt.discount)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span>{t("deliveryFee")} ({receipt.governorate}):</span>
              <span className="font-medium text-ink">
                {receipt.deliveryFee !== null ? formatPrice(receipt.deliveryFee) : (ar ? "يتم التأكيد هاتفيًا" : "Confirmed on call")}
              </span>
            </div>
            {receipt.deliveryEstimate && (
              <div className="flex justify-between text-xs text-primary font-medium">
                <span>{ar ? "موعد التوصيل المتوقع:" : "Estimated Delivery:"}</span>
                <span>{receipt.deliveryEstimate}</span>
              </div>
            )}
            <div className="flex justify-between text-sm font-bold text-ink pt-2 border-t border-line/60">
              <span>{ar ? "الإجمالي المستحق عند الاستلام:" : "Total to Pay on Delivery:"}</span>
              <span className="text-primary text-base">{formatPrice(receipt.amountDue)}</span>
            </div>
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-3">
        <Button asChild className="w-full sm:w-auto h-11 rounded-xl bg-primary text-white hover:bg-primary-hover font-semibold px-6 shadow-luxury-sm">
          <Link href={trackingUrl} className="flex items-center gap-2">
            <Truck className="h-4 w-4" />
            {ar ? "تتبع طلبي" : "Track My Order"}
          </Link>
        </Button>

        {whatsappUrl && (
          <Button asChild variant="outline" className="w-full sm:w-auto h-11 rounded-xl border-green-300 text-green-700 bg-green-50 hover:bg-green-100 font-semibold px-6">
            <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2">
              <MessageCircle className="h-4 w-4" />
              {ar ? "تواصل عبر واتساب" : "WhatsApp Shop"}
            </a>
          </Button>
        )}

        <Button asChild variant="ghost" className="w-full sm:w-auto h-11 rounded-xl text-muted hover:text-ink">
          <Link href="/products" className="flex items-center gap-1.5">
            {t("continueShopping")}
            <ArrowRight className="h-4 w-4 rtl:rotate-180" />
          </Link>
        </Button>
      </div>

      <div className="mt-12 flex items-center justify-center gap-2 text-xs text-muted">
        <ShieldCheck className="h-4 w-4 text-green-600" />
        <span>{ar ? "الدفع عند الاستلام. عاين طلبك قبل الدفع." : "Cash on delivery guaranteed. Inspect before you pay."}</span>
      </div>
    </div>
  );
}
