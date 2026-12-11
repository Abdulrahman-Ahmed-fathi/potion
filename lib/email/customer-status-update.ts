import type { Order } from "@prisma/client";
import { BRAND_NAME } from "../brand";
import { formatPrice } from "../utils";
import { formatStoreDateTime } from "../time";
import { escapeHtml, singleLine } from "./escape";
import { brandColors, emailLayout } from "./layout";
import { getEmailCopy, getEmailStatus, type EmailLocale } from "./copy";

const STATUS_COPY: Record<
  string,
  { heading: string; intro: string; badgeBg: string; badgeText: string }
> = {
  CONFIRMED: {
    heading: "Your order has been confirmed",
    intro: "We confirmed your order by phone and are preparing it for dispatch.",
    badgeBg: "#DCFCE7",
    badgeText: "#166534",
  },
  SHIPPED: {
    heading: "Your order is on the way",
    intro: "Your order has been handed to our courier and is on its way to you.",
    badgeBg: "#DBEAFE",
    badgeText: "#1E40AF",
  },
  DELIVERED: {
    heading: "Your order has been delivered",
    intro: "Your order has been delivered. Thank you for shopping with us!",
    badgeBg: "#D1FAE5",
    badgeText: "#065F46",
  },
  CANCELLED: {
    heading: "Your order has been cancelled",
    intro: "Your order has been cancelled. If you have any questions, please reply to this email.",
    badgeBg: "#FEE2E2",
    badgeText: "#991B1B",
  },
};

export function buildCustomerStatusUpdateEmail(params: {
  order: Pick<
    Order,
    | "orderNumber"
    | "firstName"
    | "lastName"
    | "total"
    | "discount"
    | "shippingFee"
    | "courierName"
    | "trackingNumber"
    | "shippedAt"
    | "locale"
  >;
  status: string;
  siteUrl: string;
  storeName?: string;
}): { subject: string; html: string; text: string } {
  const { order, status, siteUrl } = params;
  const locale: EmailLocale = order.locale === "ar" ? "ar" : "en";
  const copyText = getEmailCopy(locale);
  const brand = singleLine(params.storeName || BRAND_NAME, 60);
  const englishCopy = STATUS_COPY[status] || {
    heading: `Order update: ${status}`,
    intro: `Your order status is now ${status}.`,
    badgeBg: "#F3F4F6",
    badgeText: "#1F2937",
  };
  const copy = locale === "ar" ? { ...englishCopy, heading: copyText.statusHeading(getEmailStatus(locale, status)), intro: copyText.statusIntro(getEmailStatus(locale, status)) } : englishCopy;

  const amountDue = order.total + (order.shippingFee ?? 0) - (order.discount ?? 0);
  const trackUrl = `${siteUrl}/order-status?orderNumber=${encodeURIComponent(order.orderNumber)}`;

  const courierHtml =
    status === "SHIPPED" && (order.courierName || order.trackingNumber || order.shippedAt)
      ? `
        <div style="background:${brandColors.canvas};border:1px solid ${brandColors.line};border-radius:8px;padding:14px 16px;margin:16px 0;">
          <p style="margin:0 0 6px;font-weight:700;color:${brandColors.burgundy};font-size:13px;">${locale === "ar" ? "بيانات الشحن والتتبع" : "Courier & Tracking"}</p>
          ${order.courierName ? `<p style="margin:2px 0;font-size:13px;color:${brandColors.ink};"><strong>${copyText.courier}:</strong> ${escapeHtml(order.courierName)}</p>` : ""}
          ${order.trackingNumber ? `<p style="margin:2px 0;font-size:13px;color:${brandColors.ink};"><strong>${copyText.trackingNumber}:</strong> <bdi dir="ltr">${escapeHtml(order.trackingNumber)}</bdi></p>` : ""}
          ${order.shippedAt ? `<p style="margin:2px 0;font-size:13px;color:${brandColors.ink};"><strong>${copyText.shippedAt}:</strong> ${escapeHtml(formatStoreDateTime(order.shippedAt))}</p>` : ""}
        </div>
      `
      : "";

  const html = emailLayout({
    storeName: brand,
    locale,
    preheader: `${copy.heading} — Order #${order.orderNumber}`,
    content: `
      <span style="display:inline-block;padding:4px 10px;border-radius:999px;font-size:12px;font-weight:700;background:${copy.badgeBg};color:${copy.badgeText};margin-bottom:12px;">
        ${escapeHtml(getEmailStatus(locale, status))}
      </span>
      <h1 style="color:${brandColors.burgundy};margin:0 0 8px;font-size:20px;">${escapeHtml(copy.heading)}</h1>
      <p style="color:${brandColors.ink};margin:0 0 16px;line-height:1.6;">
        ${locale === "ar" ? "مرحبًا" : "Hi"} ${escapeHtml(order.firstName)}، ${escapeHtml(copy.intro)}
      </p>
      <p style="color:${brandColors.ink};margin:0 0 12px;font-size:14px;">
        <strong>${copyText.orderNumber}:</strong> <bdi dir="ltr">#${escapeHtml(order.orderNumber)}</bdi><br/>
        <strong>${copyText.payCod}:</strong> <bdi dir="ltr">${escapeHtml(formatPrice(amountDue))}</bdi>
      </p>
      ${courierHtml}
      <p style="margin:20px 0 0;">
        <a href="${escapeHtml(trackUrl)}" style="display:inline-block;background:${brandColors.primary};color:#FFFFFF;text-decoration:none;padding:10px 18px;border-radius:8px;font-weight:600;font-size:14px;">
          ${copyText.track}
        </a>
      </p>
    `,
  });

  const textLines = [
    `${brand} — ${copy.heading}`,
    `${copyText.orderNumber}: ${order.orderNumber}`,
    copy.intro,
    `${copyText.payCod}: ${formatPrice(amountDue)}`,
  ];
  if (status === "SHIPPED") {
    if (order.courierName) textLines.push(`${copyText.courier}: ${order.courierName}`);
    if (order.trackingNumber) textLines.push(`${copyText.trackingNumber}: ${order.trackingNumber}`);
    if (order.shippedAt) textLines.push(`${copyText.shippedAt}: ${formatStoreDateTime(order.shippedAt)}`);
  }
  textLines.push(`${copyText.track}: ${trackUrl}`);

  return {
    subject: locale === "ar" ? `${brand}: ${copy.heading} (${singleLine(order.orderNumber, 40)})` : `${brand}: ${copy.heading} (#${singleLine(order.orderNumber, 40)})`,
    html,
    text: textLines.join("\n"),
  };
}
