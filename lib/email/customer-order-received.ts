import { emailLayout, brandColors } from "./layout";
import { escapeHtml, singleLine } from "./escape";
import { parseBundleSnapshot } from "@/lib/bundle";
import { getSiteUrl } from "@/lib/site-url";
import { getEmailCopy, type EmailLocale } from "./copy";

export interface CustomerEmailOrder {
  locale?: string;
  orderNumber: string;
  firstName: string;
  lastName?: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  governorate: string;
  subtotal: number;
  discount: number;
  total: number;
  shippingFee: number | null;
  items: Array<{
    name: string;
    size?: string | null;
    quantity: number;
    price: number;
    bundleItemsSnapshot?: string | null;
  }>;
}

export interface CustomerEmailOptions {
  order: CustomerEmailOrder;
  receiptToken?: string;
  siteUrl?: string;
  storeName?: string;
  storePhone?: string;
  storeWhatsApp?: string;
  deliveryEstimate?: string | null;
}

export function buildCustomerOrderReceivedEmail({
  order,
  receiptToken,
  siteUrl,
  storeName = "POTION",
  storePhone,
  storeWhatsApp,
  deliveryEstimate,
}: CustomerEmailOptions): { subject: string; html: string; text: string } {
  const customerName = `${order.firstName} ${order.lastName || ""}`.trim();
  const locale: EmailLocale = order.locale === "ar" ? "ar" : "en";
  const copy = getEmailCopy(locale);
  const fee = order.shippingFee ?? 0;
  const grandTotal = (order.total + fee).toFixed(2);
  const effectiveSiteUrl = siteUrl || getSiteUrl();

  // Subject & Preheader
  const subject = singleLine(copy.receivedSubject(order.orderNumber, storeName));
  const preheader = locale === "ar" ? `سنتصل بك لتأكيد طلبك. المبلغ: ${grandTotal} جنيه.` : `We'll call you to confirm. Amount: ${grandTotal} EGP.`;

  // Tracking Link with Token
  const tokenParam = receiptToken ? `&t=${encodeURIComponent(receiptToken)}` : "";
  const trackingUrl = `${effectiveSiteUrl}/order-status?order=${encodeURIComponent(order.orderNumber)}${tokenParam}`;

  // Items Table Rows
  const itemsRowsHtml = order.items
    .map((item) => {
      const snapshot = item.bundleItemsSnapshot ? parseBundleSnapshot(item.bundleItemsSnapshot) : null;
      let bundleHtml = "";
      if (snapshot && snapshot.length > 0) {
        const bundleLines = snapshot
          .map(
            (c) =>
              `↳ ${c.quantity * item.quantity}× ${escapeHtml(c.name)}${c.size ? ` (${escapeHtml(c.size)})` : ""}`
          )
          .join("<br/>");
        bundleHtml = `<div style="font-size:11px;color:${brandColors.muted};margin-top:4px;padding-left:6px;border-left:2px solid ${brandColors.primary};">${bundleLines}</div>`;
      }

      return `
        <tr>
          <td style="padding:10px 8px;border-bottom:1px solid ${brandColors.line};color:${brandColors.ink};font-size:13px;">
            <strong>${escapeHtml(item.name)}</strong>${item.size ? ` <span style="color:${brandColors.muted};">(${escapeHtml(item.size)})</span>` : ""}
            ${snapshot ? ` <span style="display:inline-block;background:${brandColors.primary};color:#FFFFFF;font-size:9px;font-weight:700;padding:1px 5px;border-radius:4px;text-transform:uppercase;">${copy.bundleLabel}</span>` : ""}
            ${bundleHtml}
          </td>
          <td style="padding:10px 8px;border-bottom:1px solid ${brandColors.line};text-align:center;color:${brandColors.ink};font-size:13px;">
            ${item.quantity}
          </td>
          <td style="padding:10px 8px;border-bottom:1px solid ${brandColors.line};text-align:right;color:${brandColors.ink};font-size:13px;font-weight:600;">
            ${(item.price * item.quantity).toFixed(2)} EGP
          </td>
        </tr>`;
    })
    .join("");

  const feeDisplay =
    order.shippingFee !== null && order.shippingFee !== undefined
      ? `${order.shippingFee.toFixed(2)} EGP${deliveryEstimate ? ` (${escapeHtml(deliveryEstimate)})` : ""}`
      : copy.feeToConfirm;

  const contentHtml = `
    <h1 style="font-size:22px;color:${brandColors.burgundy};margin:0 0 14px;font-weight:700;">
      ${escapeHtml(copy.receivedTitle(customerName))}
    </h1>
    <p style="margin:0 0 16px;font-size:14px;color:${brandColors.ink};line-height:1.6;">
      ${escapeHtml(copy.receivedBody(order.orderNumber, order.phone))}
    </p>

    <!-- Ordered Items Card -->
    <div style="background-color:${brandColors.canvas};border:1px solid ${brandColors.line};border-radius:12px;padding:16px;margin:20px 0;">
      <h2 style="font-size:14px;text-transform:uppercase;letter-spacing:0.05em;color:${brandColors.burgundy};margin:0 0 10px;font-weight:700;">
        ${copy.items}
      </h2>
      <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%">
        <thead>
          <tr style="border-bottom:2px solid ${brandColors.line};">
            <th align="${locale === "ar" ? "right" : "left"}" style="padding:6px 8px;font-size:11px;color:${brandColors.muted};text-transform:uppercase;">${copy.product}</th>
            <th align="center" style="padding:6px 8px;font-size:11px;color:${brandColors.muted};text-transform:uppercase;">${copy.quantity}</th>
            <th align="${locale === "ar" ? "left" : "right"}" style="padding:6px 8px;font-size:11px;color:${brandColors.muted};text-transform:uppercase;">${copy.total}</th>
          </tr>
        </thead>
        <tbody>
          ${itemsRowsHtml}
        </tbody>
      </table>

      <!-- Totals Breakdown -->
      <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="margin-top:14px;font-size:13px;">
        <tr>
          <td align="${locale === "ar" ? "left" : "right"}" style="padding:4px 8px;color:${brandColors.muted};">${copy.subtotal}:</td>
          <td align="right" width="120" style="padding:4px 8px;color:${brandColors.ink};font-weight:600;">${order.total.toFixed(2)} EGP</td>
        </tr>
        <tr>
          <td align="${locale === "ar" ? "left" : "right"}" style="padding:4px 8px;color:${brandColors.muted};">${copy.fee} (${escapeHtml(order.governorate)}):</td>
          <td align="right" width="120" style="padding:4px 8px;color:${brandColors.ink};font-weight:600;">${feeDisplay}</td>
        </tr>
        <tr>
          <td align="right" style="padding:8px 8px 4px;font-size:15px;font-weight:700;color:${brandColors.burgundy};border-top:1px solid ${brandColors.line};">
            ${copy.amountDue}:
          </td>
          <td align="right" width="120" style="padding:8px 8px 4px;font-size:16px;font-weight:700;color:${brandColors.primary};border-top:1px solid ${brandColors.line};">
            ${grandTotal} EGP
          </td>
        </tr>
      </table>
    </div>

    <!-- Delivery Address Card -->
    <div style="background-color:${brandColors.canvas};border:1px solid ${brandColors.line};border-radius:12px;padding:16px;margin:20px 0;">
      <h3 style="font-size:12px;text-transform:uppercase;letter-spacing:0.05em;color:${brandColors.muted};margin:0 0 6px;font-weight:700;">
        ${copy.address}
      </h3>
      <p style="margin:0;font-size:13px;color:${brandColors.ink};line-height:1.5;">
        ${escapeHtml(order.address)}<br/>
        ${escapeHtml(order.city)}, ${escapeHtml(order.governorate)}
      </p>
    </div>

    <!-- Track Order CTA Button -->
    <div style="text-align:center;margin:28px 0;">
      <a href="${escapeHtml(trackingUrl)}" style="display:inline-block;background-color:${brandColors.primary};color:#FFFFFF;text-decoration:none;padding:13px 32px;border-radius:10px;font-size:14px;font-weight:600;letter-spacing:0.02em;box-shadow:0 3px 12px rgba(168,45,73,0.25);">
        ${copy.track}
      </a>
    </div>

    <p style="margin:20px 0 0;font-size:12px;color:${brandColors.muted};line-height:1.5;text-align:center;">
      ${copy.paymentMethod}: <strong>${copy.cod}</strong>. ${copy.inspect}
    </p>
  `;

  const html = emailLayout({
    storeName,
    preheader,
    content: contentHtml,
    phone: storePhone,
    whatsapp: storeWhatsApp,
    locale,
  });

  // Plain-text Fallback
  const text = `
${locale === "ar" ? "تم استلام الطلب" : "Order Received"} - ${storeName}
${copy.orderNumber}: ${order.orderNumber}

${locale === "ar" ? `مرحبًا ${customerName}،` : `Dear ${customerName},`}

${copy.receivedBody(order.orderNumber, order.phone)}

${copy.items}:
${order.items.map((i) => `- ${i.quantity}x ${i.name}${i.size ? ` (${i.size})` : ""}: ${(i.price * i.quantity).toFixed(2)} EGP`).join("\n")}

${copy.subtotal}: ${order.total.toFixed(2)} EGP
${copy.fee}: ${feeDisplay}
${copy.amountDue} (${copy.cod}): ${grandTotal} EGP

${copy.address}:
${order.address}, ${order.city}, ${order.governorate}

${copy.track}:
${trackingUrl}

${copy.signoff},
${storeName}
`.trim();

  return { subject, html, text };
}
