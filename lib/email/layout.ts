import { escapeHtml } from "./escape";

export const brandColors = {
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

export interface EmailLayoutProps {
  storeName?: string;
  preheader?: string;
  content: string;
  footerText?: string;
  phone?: string;
  whatsapp?: string;
}

export function emailLayout({
  storeName = "POTION",
  preheader,
  content,
  footerText,
  phone,
  whatsapp,
}: EmailLayoutProps): string {
  const safeStoreName = escapeHtml(storeName);
  const safePreheader = preheader ? escapeHtml(preheader) : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${safeStoreName}</title>
  <!--[if mso]>
  <style type="text/css">
    body, table, td, a { font-family: Arial, Helvetica, sans-serif !important; }
  </style>
  <![endif]-->
  <style type="text/css">
    @import url('https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap');
    body {
      margin: 0 !important;
      padding: 0 !important;
      background-color: ${brandColors.canvas} !important;
      color: ${brandColors.ink} !important;
      font-family: 'Poppins', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif !important;
      -webkit-font-smoothing: antialiased;
    }
  </style>
</head>
<body style="margin:0;padding:0;background-color:${brandColors.canvas};color:${brandColors.ink};">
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
        <!-- Main Card Container (600px max) -->
        <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width:600px;background-color:${brandColors.surface};border:1px solid ${brandColors.line};border-radius:16px;overflow:hidden;box-shadow:0 4px 20px rgba(94,22,39,0.06);">
          
          <!-- Header Banner -->
          <tr>
            <td style="background-color:${brandColors.burgundy};padding:28px 32px;text-align:center;">
              <span style="font-family:'Poppins',Arial,sans-serif;font-size:26px;font-weight:700;letter-spacing:0.1em;color:#FFFFFF;text-transform:uppercase;">
                ${safeStoreName}
              </span>
            </td>
          </tr>

          <!-- Main Content Area -->
          <tr>
            <td style="padding:32px 28px;background-color:${brandColors.surface};color:${brandColors.ink};font-size:14px;line-height:1.6;">
              ${content}
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding:24px 28px;background-color:${brandColors.blush};border-top:1px solid ${brandColors.line};text-align:center;color:${brandColors.muted};font-size:12px;line-height:1.6;">
              <p style="margin:0 0 6px;font-weight:600;color:${brandColors.burgundy};">
                ${safeStoreName} • Cash on Delivery
              </p>
              ${phone ? `<p style="margin:2px 0;">Phone: <a href="tel:${phone}" style="color:${brandColors.primary};text-decoration:none;">${escapeHtml(phone)}</a></p>` : ""}
              ${whatsapp ? `<p style="margin:2px 0;">WhatsApp: <a href="https://wa.me/${whatsapp.replace(/\\D/g, "")}" style="color:${brandColors.primary};text-decoration:none;">${escapeHtml(whatsapp)}</a></p>` : ""}
              ${footerText ? `<p style="margin:8px 0 0;font-size:11px;color:${brandColors.muted};">${escapeHtml(footerText)}</p>` : ""}
              <p style="margin:8px 0 0;font-size:11px;color:${brandColors.muted};">
                © ${new Date().getFullYear()} ${safeStoreName}. All rights reserved.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}
