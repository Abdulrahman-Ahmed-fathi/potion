import nodemailer from "nodemailer";
import type { Order, OrderItem, Product } from "@prisma/client";
import { BRAND_NAME } from "@/lib/brand";
import { getSiteUrl } from "@/lib/site-url";
import { generateReceiptToken } from "@/lib/receipt-token";
import { buildCustomerOrderReceivedEmail } from "./customer-order-received";
import { buildCustomerStatusUpdateEmail } from "./customer-status-update";
import { buildOwnerNewOrderEmail } from "./owner-new-order";
import { singleLine, escapeHtml } from "./escape";
import { brandColors, emailLayout } from "./layout";

type OrderWithItems = Order & {
  items: (OrderItem & { product?: Product })[];
};

function fromAddress(storeName: string): string | undefined {
  const from = process.env.SMTP_FROM || process.env.SMTP_USER;
  if (!from) return undefined;
  if (from.includes("<")) return from;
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
    secure: port === 465,
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 8000,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
}

export async function sendOrderEmails(
  order: OrderWithItems,
  storeName = BRAND_NAME,
  options?: { ownerNotificationEmail?: string | null; deliveryEstimate?: string | null }
): Promise<{ customerSent: boolean; adminSent: boolean }> {
  const transporter = createTransporter();
  const adminEmail = options?.ownerNotificationEmail?.trim() || process.env.ADMIN_EMAIL;
  const storeContactEmail = process.env.STORE_EMAIL || adminEmail;
  const siteUrl = getSiteUrl();

  let receiptToken = "";
  try {
    receiptToken = generateReceiptToken(order.orderNumber, order.createdAt);
  } catch {
    // ignore
  }

  const customerEmail = buildCustomerOrderReceivedEmail({
    order,
    receiptToken,
    siteUrl,
    storeName,
    deliveryEstimate: options?.deliveryEstimate ?? null,
  });

  const ownerEmail = buildOwnerNewOrderEmail({
    order,
    siteUrl,
    storeName,
  });

  if (!transporter) {
    console.log("[Email] SMTP not configured. Logged output:");
    console.log(`[Admin Email] To: ${adminEmail} | Subject: ${ownerEmail.subject}`);
    console.log(`[Customer Email] To: ${order.email} | Subject: ${customerEmail.subject}`);
    return { customerSent: false, adminSent: false };
  }

  const from = fromAddress(storeName);
  let customerSent = false;
  let adminSent = false;

  // 1. Send customer email (replyTo: store's contact email)
  if (order.email) {
    try {
      await transporter.sendMail({
        from,
        to: order.email,
        replyTo: storeContactEmail,
        subject: customerEmail.subject,
        html: customerEmail.html,
        text: customerEmail.text,
      });
      customerSent = true;
    } catch (err) {
      console.error(`[Email] Failed customer confirmation for order ${order.orderNumber}:`, err);
    }
  }

  // 2. Send owner notification email (replyTo: customer's email for 1-click reply)
  if (adminEmail) {
    try {
      await transporter.sendMail({
        from,
        to: adminEmail,
        replyTo: order.email || undefined,
        subject: ownerEmail.subject,
        html: ownerEmail.html,
        text: ownerEmail.text,
      });
      adminSent = true;
    } catch (err) {
      console.error(`[Email] Failed owner notification for order ${order.orderNumber}:`, err);
    }
  }

  return { customerSent, adminSent };
}

export async function sendOrderStatusEmail(
  order: Order,
  status: string,
  storeName = BRAND_NAME
): Promise<{ status: "sent" | "logged" | "failed" }> {
  if (!order.email) {
    return { status: "failed" };
  }

  const transporter = createTransporter();
  const siteUrl = getSiteUrl();
  const storeContactEmail = process.env.STORE_EMAIL || process.env.ADMIN_EMAIL;
  const email = buildCustomerStatusUpdateEmail({
    order,
    status,
    siteUrl,
    storeName,
  });

  if (!transporter) {
    console.log(
      `[Customer Status Email] To: ${order.email} | Status: ${status} | Subject: ${email.subject}`
    );
    return { status: "logged" };
  }

  try {
    await transporter.sendMail({
      from: fromAddress(storeName),
      to: order.email,
      replyTo: storeContactEmail,
      subject: email.subject,
      html: email.html,
      text: email.text,
    });
    return { status: "sent" };
  } catch (err) {
    console.error(`[Email] Failed status update (${status}) for order ${order.orderNumber}:`, err);
    return { status: "failed" };
  }
}

export async function sendContactEmail(data: {
  name: string;
  email: string;
  message: string;
}): Promise<{ ok: boolean; error?: string }> {
  const transporter = createTransporter();
  const adminEmail = process.env.ADMIN_EMAIL;

  if (!adminEmail) {
    console.log("[Email] ADMIN_EMAIL not set. Contact message logged:");
    console.log(data);
    return { ok: true };
  }

  const html = emailLayout({
    storeName: BRAND_NAME,
    preheader: `New message from ${escapeHtml(data.name)}`,
    content: `
      <h1 style="color:${brandColors.burgundy};margin:0 0 16px;font-size:20px;">New Contact Message</h1>
      <p style="color:${brandColors.ink};line-height:1.6;">
        <strong>From:</strong> ${escapeHtml(data.name)}<br/>
        <strong>Email:</strong> <a href="mailto:${escapeHtml(data.email)}" style="color:${brandColors.primary};">${escapeHtml(data.email)}</a>
      </p>
      <div style="background:${brandColors.canvas};padding:16px;margin:20px 0;border:1px solid ${brandColors.line};border-radius:8px;">
        <p style="color:${brandColors.ink};white-space:pre-wrap;margin:0;">${escapeHtml(data.message)}</p>
      </div>
    `,
  });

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
