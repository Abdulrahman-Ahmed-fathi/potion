import { emailLayout, brandColors } from "./layout";
import { escapeHtml, singleLine } from "./escape";
import { parseBundleSnapshot } from "@/lib/bundle";
import { getSiteUrl } from "@/lib/site-url";

export interface OwnerEmailOrder {
  id: string;
  orderNumber: string;
  firstName: string;
  lastName?: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  governorate: string;
  notes?: string | null;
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

export interface OwnerEmailOptions {
  order: OwnerEmailOrder;
  siteUrl?: string;
  storeName?: string;
}

export function buildOwnerNewOrderEmail({
  order,
  siteUrl,
  storeName = "POTION",
}: OwnerEmailOptions): { subject: string; html: string; text: string } {
  const customerName = `${order.firstName} ${order.lastName || ""}`.trim();
  const fee = order.shippingFee ?? 0;
  const grandTotal = (order.total + fee).toFixed(2);
  const effectiveSiteUrl = siteUrl || getSiteUrl();

  // Subject & Preheader per specification
  const subject = singleLine(
    `New order #${order.orderNumber} - ${customerName} - ${grandTotal} EGP - ${order.governorate}`
  );
  const preheader = `${customerName} (${order.phone}) placed an order for ${grandTotal} EGP in ${order.governorate}.`;

  const adminOrderUrl = `${effectiveSiteUrl}/admin/orders/${order.id}`;

  // Items table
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
            ${snapshot ? ` <span style="display:inline-block;background:${brandColors.primary};color:#FFFFFF;font-size:9px;font-weight:700;padding:1px 5px;border-radius:4px;text-transform:uppercase;">Bundle</span>` : ""}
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

  const feeStatus =
    order.shippingFee !== null && order.shippingFee !== undefined
      ? `${order.shippingFee.toFixed(2)} EGP`
      : `<span style="color:#b45309;font-weight:700;">Needs Confirmation</span>`;

  const contentHtml = `
    <h1 style="font-size:22px;color:${brandColors.burgundy};margin:0 0 14px;font-weight:700;">
      New Order #${escapeHtml(order.orderNumber)}
    </h1>
    <p style="margin:0 0 16px;font-size:14px;color:${brandColors.ink};line-height:1.6;">
      <strong>Customer:</strong> ${escapeHtml(customerName)}<br/>
      <strong>Phone:</strong> <a href="tel:${order.phone}" style="color:${brandColors.primary};font-weight:600;text-decoration:none;">${escapeHtml(order.phone)}</a><br/>
      <strong>Email:</strong> <a href="mailto:${order.email}" style="color:${brandColors.primary};text-decoration:none;">${escapeHtml(order.email)}</a><br/>
      <strong>Delivery Area:</strong> ${escapeHtml(order.city)}, ${escapeHtml(order.governorate)}<br/>
      <strong>Full Address:</strong> ${escapeHtml(order.address)}
    </p>

    ${
      order.notes
        ? `<div style="background-color:${brandColors.blush};border:1px solid ${brandColors.line};border-radius:8px;padding:10px 14px;margin:16px 0;font-size:13px;">
            <strong style="color:${brandColors.burgundy};">Customer Note:</strong> ${escapeHtml(order.notes)}
          </div>`
        : ""
    }

    <!-- Action Checklist -->
    <div style="background-color:${brandColors.blush};border:1px solid ${brandColors.line};border-radius:12px;padding:16px;margin:20px 0;">
      <h3 style="font-size:13px;text-transform:uppercase;letter-spacing:0.05em;color:${brandColors.burgundy};margin:0 0 8px;font-weight:700;">
        Action Required:
      </h3>
      <ol style="margin:0;padding-left:18px;font-size:13px;color:${brandColors.ink};line-height:1.6;">
        <li>Call customer on <strong>${escapeHtml(order.phone)}</strong> to confirm order.</li>
        <li>Verify address in <strong>${escapeHtml(order.governorate)}</strong>.</li>
        ${order.shippingFee === null ? `<li>Confirm delivery fee with customer.</li>` : ""}
        <li>Dispatch parcel with courier for Cash on Delivery.</li>
      </ol>
    </div>

    <!-- Items Table -->
    <div style="background-color:${brandColors.canvas};border:1px solid ${brandColors.line};border-radius:12px;padding:16px;margin:20px 0;">
      <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%">
        <thead>
          <tr style="border-bottom:2px solid ${brandColors.line};">
            <th align="left" style="padding:6px 8px;font-size:11px;color:${brandColors.muted};text-transform:uppercase;">Product</th>
            <th align="center" style="padding:6px 8px;font-size:11px;color:${brandColors.muted};text-transform:uppercase;">Qty</th>
            <th align="right" style="padding:6px 8px;font-size:11px;color:${brandColors.muted};text-transform:uppercase;">Total</th>
          </tr>
        </thead>
        <tbody>
          ${itemsRowsHtml}
        </tbody>
      </table>

      <!-- Totals Breakdown -->
      <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="margin-top:14px;font-size:13px;">
        <tr>
          <td align="right" style="padding:4px 8px;color:${brandColors.muted};">Subtotal:</td>
          <td align="right" width="120" style="padding:4px 8px;color:${brandColors.ink};font-weight:600;">${order.total.toFixed(2)} EGP</td>
        </tr>
        <tr>
          <td align="right" style="padding:4px 8px;color:${brandColors.muted};">Delivery Fee:</td>
          <td align="right" width="120" style="padding:4px 8px;color:${brandColors.ink};font-weight:600;">${feeStatus}</td>
        </tr>
        <tr>
          <td align="right" style="padding:8px 8px 4px;font-size:15px;font-weight:700;color:${brandColors.burgundy};border-top:1px solid ${brandColors.line};">
            Total to Collect on Delivery:
          </td>
          <td align="right" width="120" style="padding:8px 8px 4px;font-size:16px;font-weight:700;color:${brandColors.primary};border-top:1px solid ${brandColors.line};">
            ${grandTotal} EGP
          </td>
        </tr>
      </table>
    </div>

    <!-- Open in Admin Button -->
    <div style="text-align:center;margin:28px 0;">
      <a href="${escapeHtml(adminOrderUrl)}" style="display:inline-block;background-color:${brandColors.primary};color:#FFFFFF;text-decoration:none;padding:13px 32px;border-radius:10px;font-size:14px;font-weight:600;letter-spacing:0.02em;box-shadow:0 3px 12px rgba(168,45,73,0.25);">
        Open Order in Admin
      </a>
    </div>
  `;

  const html = emailLayout({
    storeName,
    preheader,
    content: contentHtml,
  });

  const text = `
New Order #${order.orderNumber} - ${storeName}

Customer: ${customerName}
Phone: ${order.phone}
Email: ${order.email}
Address: ${order.address}, ${order.city}, ${order.governorate}
${order.notes ? `Notes: ${order.notes}\n` : ""}
Ordered Products:
${order.items.map((i) => `- ${i.quantity}x ${i.name}${i.size ? ` (${i.size})` : ""}: ${(i.price * i.quantity).toFixed(2)} EGP`).join("\n")}

Subtotal: ${order.total.toFixed(2)} EGP
Delivery Fee: ${order.shippingFee !== null ? `${order.shippingFee.toFixed(2)} EGP` : "Pending confirmation"}
Total to Collect on Delivery: ${grandTotal} EGP

Open in Admin:
${adminOrderUrl}
`.trim();

  return { subject, html, text };
}
