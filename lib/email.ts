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
  ink: "#2D2326",
  canvas: "#FAF8F5",
  surface: "#FFFFFF",
  primary: "#A82D49",
  primaryHover: "#872138",
  blush: "#F8E5EA",
  line: "#E5C6CE",
  burgundy: "#5E1627",
  muted: "#7A686D",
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
          <div style="font-size:12px;color:${brandColors.muted};margin-top:6px;padding-left:8px;border-left:2px solid ${brandColors.primary};">
            ${componentRows}
            ${savingsAmount > 0 ? `<div style="color:#16a34a;margin-top:2px;font-weight:600;">Bundle savings: ${(savingsAmount * item.quantity).toFixed(2)} EGP (${savingsPercent}%)</div>` : ""}
          </div>
        `;
      }

      return `<tr>
        <td style="padding:10px 8px;border-bottom:1px solid ${brandColors.line};color:${brandColors.ink};">
          <strong>${escapeHtml(item.name)}</strong>${item.size ? ` (${escapeHtml(item.size)})` : ""}
          ${snapshot ? ` <span style="display:inline-block;background:${brandColors.primary};color:white;font-size:10px;padding:2px 6px;border-radius:4px;margin-left:4px;font-weight:bold;">BUNDLE</span>` : ""}
          ${bundleDetailsHtml}
        </td>
        <td style="padding:10px 8px;border-bottom:1px solid ${brandColors.line};text-align:center;color:${brandColors.ink};">${item.quantity}</td>
        <td style="padding:10px 8px;border-bottom:1px solid ${brandColors.line};text-align:right;color:${brandColors.ink};font-weight:600;">${item.price.toFixed(2)} EGP</td>
      </tr>`;
    })
    .join("");
  return `<table style="width:100%;border-collapse:collapse;margin:16px 0;">
    <thead><tr style="background:${brandColors.blush};color:${brandColors.burgundy};font-size:13px;text-transform:uppercase;letter-spacing:0.05em;">
      <th style="padding:10px 8px;text-align:left;">Product</th>
      <th style="padding:10px 8px;text-align:center;">Qty</th>
      <th style="padding:10px 8px;text-align:right;">Price</th>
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
    orderNumber: escapeHtml(order.orderNumber),
    governorate: escapeHtml(order.governorate),
    city: escapeHtml(order.city),
    address: escapeHtml(order.address),
    phone: escapeHtml(order.phone),
    notes: order.notes ? escapeHtml(order.notes) : null,
    storeName: escapeHtml(storeName),
  };
  const trackingUrl = `${siteUrl}/track?order=${encodeURIComponent(order.orderNumber)}`;
  const tableHtml = itemsTableHtml(order.items);

  const adminHtml = `
    <div style="font-family:'Poppins',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;max-width:640px;margin:0 auto;background:${brandColors.canvas};padding:32px;color:${brandColors.ink};border:1px solid ${brandColors.line};border-radius:12px;">
      <h1 style="color:${brandColors.burgundy};margin:0 0 16px;font-size:24px;">New Order Received</h1>
      <p style="margin:0 0 8px;font-size:15px;"><strong>Order #:</strong> ${safe.orderNumber}</p>
      <p style="margin:0 0 8px;font-size:15px;"><strong>Date:</strong> ${formatStoreDateTime(order.createdAt)}</p>
      <p style="margin:0 0 8px;font-size:15px;"><strong>Customer:</strong> ${safe.customerName}</p>
      <p style="margin:0 0 8px;font-size:15px;"><strong>Phone:</strong> ${safe.phone}</p>
      <p style="margin:0 0 8px;font-size:15px;"><strong>Delivery Address:</strong> ${safe.address}, ${safe.city}, ${safe.governorate}</p>
      ${safe.notes ? `<p style="margin:0 0 8px;font-size:15px;"><strong>Notes:</strong> ${safe.notes}</p>` : ""}

      <h2 style="color:${brandColors.burgundy};margin:24px 0 8px;font-size:18px;">Items Ordered</h2>
      ${tableHtml}

      <div style="text-align:right;margin-top:16px;font-size:15px;">
        <p style="margin:4px 0;">Items Subtotal: ${order.total.toFixed(2)} EGP</p>
        ${
          hasShippingFee(order)
            ? `<p style="margin:4px 0;">Delivery fee: ${(order.shippingFee as number).toFixed(2)} EGP</p>
        <p style="margin:6px 0;font-size:18px;color:${brandColors.primary};"><strong>Total to collect on delivery: ${amountDue(order).toFixed(2)} EGP</strong></p>`
            : `<p style="margin:6px 0;font-size:18px;color:${brandColors.primary};"><strong>Items total: ${order.total.toFixed(2)} EGP</strong> <span style="font-size:13px;color:${brandColors.muted};">(delivery fee not recorded)</span></p>`
        }
      </div>

      <div style="background:${brandColors.surface};padding:16px 20px;margin:24px 0;border:1px solid ${brandColors.line};border-radius:8px;">
        <p style="margin:0;color:${brandColors.ink};"><strong>Payment Method:</strong> Cash on delivery only</p>
        <p style="margin:6px 0 0;color:${brandColors.muted};font-size:13px;">${hasShippingFee(order) ? SHIPPING_INCLUDED_NOTE : "Delivery fee must be confirmed with customer."}</p>
      </div>

      <a href="${siteUrl}/admin/orders/${order.id}" style="display:inline-block;background:${brandColors.primary};color:white;padding:12px 28px;text-decoration:none;border-radius:8px;font-weight:600;font-size:14px;">
        View Order in Admin
      </a>
    </div>`;

  const customerHtml = `
    <div style="font-family:'Poppins',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;max-width:640px;margin:0 auto;background:${brandColors.canvas};padding:32px;color:${brandColors.ink};border:1px solid ${brandColors.line};border-radius:12px;">
      <h1 style="color:${brandColors.burgundy};margin:0 0 16px;font-size:24px;">Thank you for your order!</h1>
      <p style="font-size:15px;line-height:1.6;color:${brandColors.ink};">
        Dear ${safe.customerName},<br/>
        We have received your order and are preparing it. Here is your summary:
      </p>

      <p style="font-size:15px;"><strong>Order #:</strong> ${safe.orderNumber}</p>
      <p style="font-size:15px;"><strong>Delivery Address:</strong> ${safe.address}, ${safe.city}, ${safe.governorate}</p>

      <h2 style="color:${brandColors.burgundy};margin:24px 0 8px;font-size:18px;">Items Ordered</h2>
      ${tableHtml}

      <div style="text-align:right;margin-top:16px;font-size:15px;">
        <p style="margin:4px 0;">Items Subtotal: ${order.total.toFixed(2)} EGP</p>
        ${
          hasShippingFee(order)
            ? `<p style="margin:4px 0;">Delivery fee: ${(order.shippingFee as number).toFixed(2)} EGP</p>
        <p style="margin:6px 0;font-size:18px;color:${brandColors.primary};"><strong>Total to pay on delivery: ${amountDue(order).toFixed(2)} EGP</strong></p>`
            : `<p style="margin:6px 0;font-size:18px;color:${brandColors.primary};"><strong>Total: ${order.total.toFixed(2)} EGP</strong> <span style="font-size:13px;color:${brandColors.muted};">(excluding delivery)</span></p>`
        }
      </div>

      <div style="background:${brandColors.surface};padding:16px 20px;margin:16px 0;border:1px solid ${brandColors.line};border-radius:8px;">
        <p style="margin:0;color:${brandColors.ink};"><strong>${PAYMENT_NOTE}</strong></p>
        <p style="margin:6px 0 0;color:${brandColors.muted};font-size:13px;">${hasShippingFee(order) ? SHIPPING_INCLUDED_NOTE : "We'll confirm the delivery fee with you after you place your order."}</p>
      </div>

      <div style="background:${brandColors.surface};padding:20px;margin:24px 0;border:1px solid ${brandColors.line};text-align:center;border-radius:8px;">
        <p style="margin:0 0 12px;color:${brandColors.ink};">
          Want to check your order status? Visit our tracking page and enter your order number above,
          or use the button below.
        </p>
        <a href="${escapeHtml(trackingUrl)}" style="display:inline-block;background:${brandColors.primary};color:white;padding:12px 28px;text-decoration:none;border-radius:8px;font-weight:600;font-size:14px;">
          Track Your Order
        </a>
      </div>

      <p style="color:${brandColors.ink};">We will contact you on <strong>${safe.phone}</strong> to confirm delivery.</p>
      <p style="color:${brandColors.ink};margin-top:24px;">With gratitude,<br/>${safe.storeName}</p>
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
    <div style="font-family:'Poppins',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;max-width:600px;margin:0 auto;background:${brandColors.canvas};padding:32px;border:1px solid ${brandColors.line};border-radius:12px;">
      <h1 style="color:${brandColors.burgundy};margin:0 0 16px;font-size:22px;">New Contact Message</h1>
      <p style="color:${brandColors.ink};line-height:1.6;">
        <strong>From:</strong> ${escapeHtml(data.name)}<br/>
        <strong>Email:</strong> ${escapeHtml(data.email)}
      </p>
      <div style="background:${brandColors.surface};padding:20px;margin:20px 0;border:1px solid ${brandColors.line};border-radius:8px;">
        <p style="color:${brandColors.ink};white-space:pre-wrap;">${escapeHtml(data.message)}</p>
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
