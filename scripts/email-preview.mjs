import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");
const previewsDir = path.join(rootDir, "email-previews");

if (!fs.existsSync(previewsDir)) {
  fs.mkdirSync(previewsDir, { recursive: true });
}

// Brand tokens
const brandColors = {
  primary: "#A82D49",
  primaryHover: "#872138",
  blush: "#F8E5EA",
  canvas: "#FAF8F5",
  surface: "#FFFFFF",
  ink: "#2D2326",
  muted: "#7A686D",
  line: "#E5C6CE",
  burgundy: "#5E1627",
};

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function emailLayout({ storeName = "POTION", preheader, content, phone = "01012345678", whatsapp = "01012345678", locale = "en" }) {
  const rtl = locale === "ar";
  const font = rtl ? "Cairo, Tahoma, Arial, sans-serif" : "Arial, Helvetica, sans-serif";
  const safeStoreName = escapeHtml(storeName);
  const safePreheader = preheader ? escapeHtml(preheader) : "";

  return `<!DOCTYPE html>
<html lang="${rtl ? "ar-EG" : "en"}" dir="${rtl ? "rtl" : "ltr"}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${safeStoreName}</title>
  <style type="text/css">
    @import url('https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap');
    body {
      margin: 0 !important;
      padding: 0 !important;
      background-color: ${brandColors.canvas} !important;
      color: ${brandColors.ink} !important;
      font-family: ${font} !important;
      -webkit-font-smoothing: antialiased;
    }
  </style>
</head>
<body dir="${rtl ? "rtl" : "ltr"}" style="margin:0;padding:0;background-color:${brandColors.canvas};color:${brandColors.ink};font-family:${font};">
  ${
    safePreheader
      ? `<div style="display:none;font-size:1px;color:${brandColors.canvas};line-height:1px;max-height:0px;max-width:0px;opacity:0;overflow:hidden;">
          ${safePreheader}
        </div>`
      : ""
  }
  <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color:${brandColors.canvas};padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width:600px;background-color:${brandColors.surface};border:1px solid ${brandColors.line};border-radius:16px;overflow:hidden;box-shadow:0 4px 20px rgba(94,22,39,0.06);">
          <tr>
            <td style="background-color:${brandColors.burgundy};padding:28px 32px;text-align:center;">
              <span style="font-family:'Poppins',Arial,sans-serif;font-size:26px;font-weight:700;letter-spacing:0.1em;color:#FFFFFF;text-transform:uppercase;">
                ${safeStoreName}
              </span>
            </td>
          </tr>
          <tr>
            <td dir="${rtl ? "rtl" : "ltr"}" align="${rtl ? "right" : "left"}" style="padding:32px 28px;background-color:${brandColors.surface};color:${brandColors.ink};font-size:14px;line-height:1.8;text-align:${rtl ? "right" : "left"};font-family:${font};">
              ${content}
            </td>
          </tr>
          <tr>
            <td style="padding:24px 28px;background-color:${brandColors.blush};border-top:1px solid ${brandColors.line};text-align:center;color:${brandColors.muted};font-size:12px;line-height:1.6;">
              <p style="margin:0 0 6px;font-weight:600;color:${brandColors.burgundy};">${safeStoreName} • Cash on Delivery</p>
              <p style="margin:2px 0;">Phone: <a href="tel:${phone}" style="color:${brandColors.primary};text-decoration:none;">${phone}</a></p>
              <p style="margin:2px 0;">WhatsApp: <a href="https://wa.me/201012345678" style="color:${brandColors.primary};text-decoration:none;">${whatsapp}</a></p>
              <p style="margin:8px 0 0;font-size:11px;color:${brandColors.muted};">© ${new Date().getFullYear()} ${safeStoreName}. All rights reserved.</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

// Sample 1: Standard Customer Email with shipping fee
const sample1Html = emailLayout({
  storeName: "POTION",
  preheader: "We'll call you to confirm. Amount: 1,450.00 EGP.",
  content: `
    <h1 style="font-size:22px;color:${brandColors.burgundy};margin:0 0 14px;font-weight:700;">
      Thank you for your order, Mariam El-Sayed!
    </h1>
    <p style="margin:0 0 16px;font-size:14px;color:${brandColors.ink};line-height:1.6;">
      We have received your order <strong>#POT-20261116-0042</strong>. Our team will call you on <strong>01012345678</strong> to confirm your order details and delivery time before dispatching it. Please keep your phone nearby.
    </p>
    <div style="background-color:${brandColors.canvas};border:1px solid ${brandColors.line};border-radius:12px;padding:16px;margin:20px 0;">
      <h2 style="font-size:14px;text-transform:uppercase;letter-spacing:0.05em;color:${brandColors.burgundy};margin:0 0 10px;font-weight:700;">Ordered Products</h2>
      <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%">
        <tr>
          <td style="padding:10px 8px;border-bottom:1px solid ${brandColors.line};color:${brandColors.ink};font-size:13px;">
            <strong>Velvet Orchid Eau de Parfum</strong> (100ml)
          </td>
          <td align="center" style="padding:10px 8px;border-bottom:1px solid ${brandColors.line};font-size:13px;">1</td>
          <td align="right" style="padding:10px 8px;border-bottom:1px solid ${brandColors.line};font-weight:600;font-size:13px;">1,400.00 EGP</td>
        </tr>
      </table>
      <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="margin-top:14px;font-size:13px;">
        <tr><td align="right" style="padding:4px 8px;color:${brandColors.muted};">Subtotal:</td><td align="right" width="120" style="padding:4px 8px;font-weight:600;">1,400.00 EGP</td></tr>
        <tr><td align="right" style="padding:4px 8px;color:${brandColors.muted};">Delivery Fee (Cairo):</td><td align="right" width="120" style="padding:4px 8px;font-weight:600;">50.00 EGP</td></tr>
        <tr><td align="right" style="padding:8px 8px 4px;font-size:15px;font-weight:700;color:${brandColors.burgundy};border-top:1px solid ${brandColors.line};">Amount Due on Delivery:</td><td align="right" width="120" style="padding:8px 8px 4px;font-size:16px;font-weight:700;color:${brandColors.primary};border-top:1px solid ${brandColors.line};">1,450.00 EGP</td></tr>
      </table>
    </div>
    <div style="text-align:center;margin:28px 0;">
      <a href="https://potion.eg/order-status?order=POT-20261116-0042&t=sampletoken" style="display:inline-block;background-color:${brandColors.primary};color:#FFFFFF;text-decoration:none;padding:13px 32px;border-radius:10px;font-size:14px;font-weight:600;">
        Track Your Order
      </a>
    </div>
  `,
});

// Sample 2: Owner Notification Email with Bundle and Arabic notes
const sample2Html = emailLayout({
  storeName: "POTION",
  preheader: "Nouran Ahmed (01123456789) placed an order for 2,150.00 EGP in Alexandria.",
  content: `
    <h1 style="font-size:22px;color:${brandColors.burgundy};margin:0 0 14px;font-weight:700;">
      New Order #POT-20261116-0043
    </h1>
    <p style="margin:0 0 16px;font-size:14px;color:${brandColors.ink};line-height:1.6;">
      <strong>Customer:</strong> Nouran Ahmed<br/>
      <strong>Phone:</strong> <a href="tel:01123456789" style="color:${brandColors.primary};font-weight:600;">01123456789</a><br/>
      <strong>Email:</strong> nouran@example.com<br/>
      <strong>Delivery Area:</strong> Smouha, Alexandria<br/>
      <strong>Full Address:</strong> شارع فوزي معاذ، عمارة 14، الدور الخامس
    </p>
    <div style="background-color:${brandColors.blush};border:1px solid ${brandColors.line};border-radius:8px;padding:10px 14px;margin:16px 0;font-size:13px;">
      <strong style="color:${brandColors.burgundy};">Customer Note:</strong> يرجى الاتصال بعد الساعة 3 عصراً
    </div>
    <div style="background-color:${brandColors.blush};border:1px solid ${brandColors.line};border-radius:12px;padding:16px;margin:20px 0;">
      <h3 style="font-size:13px;text-transform:uppercase;color:${brandColors.burgundy};margin:0 0 8px;font-weight:700;">Action Required:</h3>
      <ol style="margin:0;padding-left:18px;font-size:13px;color:${brandColors.ink};line-height:1.6;">
        <li>Call customer on <strong>01123456789</strong> to confirm order.</li>
        <li>Verify address in <strong>Alexandria</strong>.</li>
        <li>Dispatch parcel with courier for Cash on Delivery.</li>
      </ol>
    </div>
    <div style="text-align:center;margin:28px 0;">
      <a href="https://potion.eg/admin/orders/sample-order-id" style="display:inline-block;background-color:${brandColors.primary};color:#FFFFFF;text-decoration:none;padding:13px 32px;border-radius:10px;font-size:14px;font-weight:600;">
        Open Order in Admin
      </a>
    </div>
  `,
});

const arabicCustomerHtml = emailLayout({
  storeName: "POTION",
  locale: "ar",
  preheader: "تم استلام طلبك. سيتصل بك فريقنا لتأكيد التفاصيل.",
  content: `
    <h1 style="font-size:22px;color:${brandColors.burgundy};margin:0 0 14px;font-weight:700;">شكرًا لطلبك يا مريم!</h1>
    <p style="margin:0 0 16px;font-size:14px;color:${brandColors.ink};line-height:1.8;">استلمنا طلبك رقم <bdi dir="ltr">#POT-20261116-0042</bdi>. سيتصل بك فريقنا على <bdi dir="ltr">01012345678</bdi> لتأكيد التفاصيل وموعد التوصيل.</p>
    <h2 style="font-size:14px;color:${brandColors.burgundy};margin:0 0 10px;font-weight:700;">المنتجات المطلوبة</h2>
    <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%"><tr><td style="padding:10px 8px;border-bottom:1px solid ${brandColors.line};">عطر Velvet Orchid (100ml)</td><td align="center" style="padding:10px 8px;border-bottom:1px solid ${brandColors.line};">1</td><td align="left" style="padding:10px 8px;border-bottom:1px solid ${brandColors.line};"><bdi dir="ltr">1,450.00 EGP</bdi></td></tr></table>
    <p style="margin:20px 0;"><strong>المبلغ المستحق عند الاستلام:</strong> <bdi dir="ltr">1,450.00 EGP</bdi></p>
    <p style="text-align:center;margin:28px 0;"><a href="https://potion.eg/order-status?order=POT-20261116-0042" style="display:inline-block;background-color:${brandColors.primary};color:#FFFFFF;text-decoration:none;padding:13px 32px;border-radius:10px;font-size:14px;font-weight:600;">تتبع طلبك</a></p>
  `,
});

const arabicOwnerHtml = emailLayout({
  storeName: "POTION",
  locale: "ar",
  preheader: "طلب جديد من نوران أحمد بقيمة 2,150.00 جنيه.",
  content: `
    <h1 style="font-size:22px;color:${brandColors.burgundy};margin:0 0 14px;font-weight:700;">طلب جديد رقم <bdi dir="ltr">POT-20261116-0043</bdi></h1>
    <p style="margin:0 0 16px;font-size:14px;color:${brandColors.ink};line-height:1.8;"><strong>العميل:</strong> نوران أحمد<br/><strong>الهاتف:</strong> <bdi dir="ltr">01123456789</bdi><br/><strong>البريد الإلكتروني:</strong> nouran@example.com<br/><strong>منطقة التوصيل:</strong> سموحة، الإسكندرية<br/><strong>العنوان بالتفصيل:</strong> شارع فوزي معاذ، عمارة 14</p>
    <h2 style="font-size:14px;color:${brandColors.burgundy};margin:20px 0 10px;font-weight:700;">إجراءات مطلوبة</h2>
    <ol style="padding-right:20px;font-size:13px;line-height:1.8;"><li>اتصل بالعميل لتأكيد الطلب.</li><li>تحقق من عنوان التوصيل.</li><li>أرسل الشحنة للدفع عند الاستلام.</li></ol>
    <p style="text-align:center;margin:28px 0;"><a href="https://potion.eg/admin/orders/sample-order-id" style="display:inline-block;background-color:${brandColors.primary};color:#FFFFFF;text-decoration:none;padding:13px 32px;border-radius:10px;font-size:14px;font-weight:600;">افتح الطلب في لوحة التحكم</a></p>
  `,
});

fs.writeFileSync(path.join(previewsDir, "customer-order-received.html"), sample1Html, "utf-8");
fs.writeFileSync(path.join(previewsDir, "owner-new-order.html"), sample2Html, "utf-8");
fs.writeFileSync(path.join(previewsDir, "customer-order-received-ar.html"), arabicCustomerHtml, "utf-8");
fs.writeFileSync(path.join(previewsDir, "owner-new-order-ar.html"), arabicOwnerHtml, "utf-8");

console.log("Email previews rendered successfully:");
console.log("- " + path.join(previewsDir, "customer-order-received.html"));
console.log("- " + path.join(previewsDir, "owner-new-order.html"));
console.log("- " + path.join(previewsDir, "customer-order-received-ar.html"));
console.log("- " + path.join(previewsDir, "owner-new-order-ar.html"));
