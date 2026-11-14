import nodemailer from "nodemailer";
import type { Order, OrderItem, Product } from "@prisma/client";
import { PAYMENT_NOTE, SHIPPING_INCLUDED_NOTE, hasShippingFee, amountDue } from "@/lib/store-policy";
import { BRAND_NAME } from "@/lib/brand";
import { escapeHtml } from "@/lib/escape-html";
import { formatStoreDateTime } from "@/lib/time";
import { parseBundleSnapshot } from "@/lib/bundle";

type OrderWithItems = Order & {
  items: (OrderItem & { product?: Product })[];
};

const brandColors = {
  black: "#0A0A0A",
  cream: "#F5EFE6",
  brown: "#3D1C10",
};

/** One-line text for headers (subject): no CR/LF, bounded length. */
function singleLine(value: string, max = 80): string {
  return value.replace(/[\r\n]+/g, " ").trim().slice(0, max);
}

/** `"POTION" <shop@example.com>`; falls back to the raw value. */
function fromAddress(storeName: string): string | undefined {
  const from = process.env.SMTP_FROM || process.env.SMTP_USER;
  if (!from) return undefined;
  if (from.includes("<")) return from; // already "Name <addr>"
  if (!from.includes("@")) return from;
  return `"${singleLine(storeName, 60).replace(/"/g, "")}" <${from}>`;
}

function createTransporter() {
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER) return null;
  if (process.env.SMTP_HOST.includes("@")) {
    console.error("[Email] SMTP_HOST must be a mail server hostname, not an email address.");
    return null;
  }

  const port = Number(process.env.SMTP_PORT || 587);

  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    // Port 465 is implicit TLS; 587/25 upgrade with STARTTLS.
    secure: port === 465,
    // Never let a dead mail server hang a request.
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 10000,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
}

function itemsTableHtml(
  items: OrderWithItems["items"]
): string {
  const rows = items
    .map((item) => {
      const snapshot = item.bundleItemsSnapshot
        ? parseBundleSnapshot(item.bundleItemsSnapshot)
        : null;

      let bundleDetailsHtml = "";
      if (snapshot && snapshot.length > 0) {
        const regularTotal = snapshot.reduce((sum, c) => sum + c.regularPrice * c.quantity, 0);
        const bundleTotal = snapshot.reduce((sum, c) => sum + c.effectiveUnitPrice * c.quantity, 0);
        const savingsAmount = regularTotal - bundleTotal;
        const savingsPercent = regularTotal > 0 ? Math.round((savingsAmount / regularTotal) * 100) : 0;

        const componentRows = snapshot
          .map(
            (comp) =>
              `<div>↳ ${comp.quantity * item.quantity}× ${escapeHtml(comp.name)}${
                comp.size ? ` (${escapeHtml(comp.size)})` : ""
              } — ${comp.effectiveUnitPrice.toFixed(2)} EGP each</div>`
          )
          .join("");
        bundleDetailsHtml = `
          <div style="font-size:12px;color:#555;margin-top:6px;padding-left:8px;border-left:2px solid #D4AF37;">
            ${componentRows}
            ${savingsAmount > 0 ? `<div style="color:#16a34a;margin-top:2px;">Bundle savings: ${(savingsAmount * item.quantity).toFixed(2)} EGP (${savingsPercent}%)</div>` : ""}
          </div>
        `;
      }

      return `<tr>
        <td style="padding:8px;border-bottom:1px solid #E8DDD0;">
          ${escapeHtml(item.name)}${item.size ? ` (${escapeHtml(item.size)})` : ""}
          ${snapshot ? ` <span style="display:inline-block;background:#3D1C10;color:#F5EFE6;font-size:10px;padding:2px 6px;border-radius:4px;margin-left:4px;">BUNDLE</span>` : ""}
          ${bundleDetailsHtml}
        </td>
        <td style="padding:8px;border-bottom:1px solid #E8DDD0;text-align:center;">${item.quantity}</td>
        <td style="padding:8px;border-bottom:1px solid #E8DDD0;text-align:right;">${item.price.toFixed(2)} EGP</td>
      </tr>`;
    })
    .join("");
  return `<table style="width:100%;border-collapse:collapse;margin:16px 0;">
    <thead><tr style="background:${brandColors.cream};">
      <th style="padding:8px;text-align:left;">Product</th>
      <th style="padding:8px;text-align:center;">Qty</th>
      <th style="padding:8px;text-align:right;">Price</th>
    </tr></thead>
    <tbody>${rows}</tbody>
  </table>`;
}

export async function sendOrderEmails(
  order: OrderWithItems,
  storeName = BRAND_NAME
): Promise<void> {
  const transporter = createTransporter();
  const adminEmail = process.env.ADMIN_EMAIL;
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const customerName = `${order.firstName} ${order.lastName}`;
  const safe = {
    customerName: escapeHtml(customerName),
    firstName: escapeHtml(order.firstName),
    phone: escapeHtml(order.phone),
    email: escapeHtml(order.email),
    address: escapeHtml(`${order.address}, ${order.city}, ${order.governorate}`),
    governorate: escapeHtml(order.governorate),
    notes: order.notes ? escapeHtml(order.notes) : "",
    orderNumber: escapeHtml(order.orderNumber),
    storeName: escapeHtml(storeName),
  };
  const trackingUrl = `${siteUrl}/order-status?order=${encodeURIComponent(order.orderNumber)}`;

  const adminHtml = `
    <div style="font-family:Georgia,serif;max-width:600px;margin:0 auto;background:${brandColors.cream};padding:32px;">
      <h1 style="color:${brandColors.brown};margin:0 0 16px;">New Order #${safe.orderNumber}</h1>
      <p style="color:${brandColors.black};">Date: ${formatStoreDateTime(order.createdAt)}</p>
      <h2 style="color:${brandColors.brown};font-size:18px;">Customer</h2>
      <p style="color:${brandColors.black};line-height:1.6;">
        ${safe.customerName}<br/>
        ${safe.phone}<br/>
        ${safe.email}<br/>
        ${safe.address}
      </p>
      ${order.notes ? `<p><strong>Notes:</strong> ${safe.notes}</p>` : ""}
      <h2 style="color:${brandColors.brown};font-size:18px;">Items</h2>
      ${itemsTableHtml(order.items)}
      <p style="font-size:18px;color:${brandColors.brown};"><strong>Items total: ${order.total.toFixed(2)} EGP</strong></p>
      ${
        hasShippingFee(order)
          ? `<p style="color:${brandColors.black};">Delivery fee (${safe.governorate}): ${(order.shippingFee as number).toFixed(2)} EGP.</p>
      <p style="font-size:18px;color:${brandColors.brown};"><strong>Cash on delivery: ${amountDue(order).toFixed(2)} EGP</strong></p>`
          : `<p style="color:${brandColors.black};">Payment: cash on delivery. <strong>No delivery price is set for ${safe.governorate}</strong> — add it from the order page so the customer sees the final amount.</p>`
      }
      <a href="${escapeHtml(siteUrl)}/admin/orders/${encodeURIComponent(order.id)}" style="display:inline-block;background:${brandColors.brown};color:white;padding:12px 24px;text-decoration:none;margin-top:16px;">View in Dashboard</a>
    </div>`;

  const customerHtml = `
    <div style="font-family:Georgia,serif;max-width:600px;margin:0 auto;background:${brandColors.cream};padding:32px;">
      <h1 style="color:${brandColors.brown};margin:0 0 8px;">${safe.storeName}</h1>
      <p style="color:${brandColors.black};font-size:16px;">Dear ${safe.firstName},</p>
      <p style="color:${brandColors.black};">Thank you for your order. We have received it and will contact you shortly.</p>

      <div style="background:white;padding:24px;margin:24px 0;text-align:center;border:1px solid #E8DDD0;">
        <p style="margin:0;color:${brandColors.black};font-size:14px;">Order Number</p>
        <p style="margin:8px 0 0;font-size:28px;color:${brandColors.brown};font-weight:bold;">${safe.orderNumber}</p>
      </div>

      <h2 style="color:${brandColors.brown};font-size:18px;">Delivery Details</h2>
      <p style="color:${brandColors.black};line-height:1.6;">
        ${safe.customerName}<br/>
        ${safe.phone}<br/>
        ${safe.address}
      </p>
      ${order.notes ? `<p style="color:${brandColors.black};"><strong>Notes:</strong> ${safe.notes}</p>` : ""}

      <h2 style="color:${brandColors.brown};font-size:18px;">Order Summary</h2>
      ${itemsTableHtml(order.items)}
      <div style="text-align:right;margin:8px 0;">
        <p style="margin:4px 0;color:${brandColors.black};">Subtotal: ${order.subtotal.toFixed(2)} EGP</p>
        ${order.discount > 0 ? `<p style="margin:4px 0;color:#16a34a;">Discount: -${order.discount.toFixed(2)} EGP</p>` : ""}
        ${
          hasShippingFee(order)
            ? `<p style="margin:4px 0;color:${brandColors.black};">Delivery fee: ${(order.shippingFee as number).toFixed(2)} EGP</p>
        <p style="margin:4px 0;font-size:18px;color:${brandColors.brown};"><strong>Total to pay on delivery: ${amountDue(order).toFixed(2)} EGP</strong></p>`
            : `<p style="margin:4px 0;font-size:18px;color:${brandColors.brown};"><strong>Total: ${order.total.toFixed(2)} EGP</strong> <span style="font-size:13px;">(excluding delivery)</span></p>`
        }
      </div>

      <div style="background:white;padding:16px 20px;margin:16px 0;border:1px solid #E8DDD0;">
        <p style="margin:0;color:${brandColors.black};"><strong>${PAYMENT_NOTE}</strong></p>
        <p style="margin:6px 0 0;color:${brandColors.black};">${hasShippingFee(order) ? SHIPPING_INCLUDED_NOTE : "We'll confirm the delivery fee with you after you place your order."}</p>
      </div>

      <div style="background:white;padding:20px;margin:24px 0;border:1px solid #E8DDD0;text-align:center;">
        <p style="margin:0 0 12px;color:${brandColors.black};">
          Want to check your order status? Visit our tracking page and enter your order number above,
          or use the button below.
        </p>
        <a href="${escapeHtml(trackingUrl)}" style="display:inline-block;background:${brandColors.brown};color:white;padding:12px 28px;text-decoration:none;">
          Track Your Order
        </a>
      </div>

      <p style="color:${brandColors.black};">We will contact you on <strong>${safe.phone}</strong> to confirm delivery.</p>
      <p style="color:${brandColors.black};margin-top:24px;">With gratitude,<br/>${safe.storeName}</p>
    </div>`;

  if (!transporter) {
    console.log("[Email] SMTP not configured. Order emails logged to console:");
    console.log(`Admin email to: ${adminEmail}`);
    console.log(`Customer email to: ${order.email}`);
    console.log(`Order: ${order.orderNumber}, Total: ${order.total}`);
    console.log(`Tracking URL: ${trackingUrl}`);
    return;
  }

  // Admin and customer emails are independent: one failing must not stop the other.
  const from = fromAddress(storeName);
  const jobs: Array<{ label: string; send: () => Promise<unknown> }> = [];

  if (adminEmail) {
    jobs.push({
      label: "admin notification",
      send: () =>
        transporter.sendMail({
          from,
          to: adminEmail,
          subject: `New Order #${order.orderNumber} - ${singleLine(customerName)}`,
          html: adminHtml,
        }),
    });
  } else {
    console.warn("[Email] ADMIN_EMAIL not set; the shop owner is NOT notified of new orders.");
  }

  if (order.email) {
    jobs.push({
      label: "customer confirmation",
      send: () =>
        transporter.sendMail({
          from,
          to: order.email,
          subject: `Order Confirmed - ${order.orderNumber} - ${singleLine(storeName, 60)}`,
          html: customerHtml,
        }),
    });
  } else {
    console.warn("[Email] Order has no customer email; skipping confirmation email.");
  }

  const results = await Promise.allSettled(jobs.map((j) => j.send()));
  results.forEach((r, i) => {
    if (r.status === "rejected") {
      console.error(
        `[Email] FAILED ${jobs[i].label} for order ${order.orderNumber}:`,
        r.reason
      );
    }
  });
}

export async function sendContactEmail(data: {
  name: string;
  email: string;
  message: string;
}): Promise<{ ok: boolean; error?: string }> {
  const transporter = createTransporter();
  const adminEmail = process.env.ADMIN_EMAIL;

  if (!adminEmail) {
    console.log("[Email] ADMIN_EMAIL not set. Contact form logged:");
    console.log(data);
    return { ok: true };
  }

  const html = `
    <div style="font-family:Georgia,serif;max-width:600px;margin:0 auto;background:${brandColors.cream};padding:32px;">
      <h1 style="color:${brandColors.brown};margin:0 0 16px;">New Contact Message</h1>
      <p style="color:${brandColors.black};line-height:1.6;">
        <strong>From:</strong> ${escapeHtml(data.name)}<br/>
        <strong>Email:</strong> ${escapeHtml(data.email)}
      </p>
      <div style="background:white;padding:20px;margin:20px 0;border:1px solid #E8DDD0;">
        <p style="color:${brandColors.black};white-space:pre-wrap;">${escapeHtml(data.message)}</p>
      </div>
    </div>`;

  if (!transporter) {
    console.log("[Email] SMTP not configured. Contact message logged to console.");
    return { ok: true };
  }

  try {
    await transporter.sendMail({
      from: fromAddress(BRAND_NAME),
      to: adminEmail,
      replyTo: data.email,
      subject: `Contact Form - ${singleLine(data.name)}`,
      html,
    });
    return { ok: true };
  } catch (error) {
    console.error("[Email] Failed to send contact email:", error);
    return { ok: false, error: "Failed to send message" };
  }
}