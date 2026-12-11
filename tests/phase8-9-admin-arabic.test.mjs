import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { getEmailCopy, getEmailStatus } from "../lib/email/copy.ts";

const root = process.cwd();
const source = (file) => fs.readFileSync(path.join(root, file), "utf8");

test("admin language follows the profile before cookie fallback and can be switched in the top bar", () => {
  const layout = source("app/(admin)/admin/layout.tsx");
  const topbar = source("components/admin/AdminTopbar.tsx");
  assert.match(layout, /const uiLocale[^;]*isAppLocale\(adminUser\.locale\)[\s\S]*?isAppLocale\(cookieLocale\)/);
  assert.match(topbar, /PATCH.*\/api\/admin\/profile|\/api\/admin\/profile/s);
});

test("new admin order events are translation keys with structured values; legacy text is preserved", () => {
  const routes = ["confirm", "contact-log", "payment", "shipping", "status"]
    .map((name) => source(`app/api/admin/orders/[id]/${name}/route.ts`)).join("\n");
  assert.match(routes, /message:\s*"i18n\.admin\.events\./);
  assert.match(routes, /meta:\s*JSON\.stringify\(/);
  const localizer = source("lib/admin-event-i18n.ts");
  assert.match(localizer, /if \(!event\.message\.startsWith\("i18n\."\)\) return event\.message/);
  assert.match(localizer, /contactResult/);
});

test("Arabic and English mail copy uses RTL/LTR layout, appropriate font stacks and translated status", () => {
  const ar = getEmailCopy("ar");
  const en = getEmailCopy("en");
  assert.equal(ar.direction, "rtl");
  assert.match(ar.font, /Cairo.*Tahoma.*Arial.*sans-serif/);
  assert.equal(en.direction, "ltr");
  const layout = source("lib/email/layout.ts");
  assert.match(layout, /lang=\"\$\{locale === \"ar\" \? \"ar-EG\" : \"en\"\}\" dir=\"\$\{copy\.direction\}\"/);
  assert.match(layout, /align=\"\$\{locale === \"ar\" \? \"right\" : \"left\"\}\"/);
  assert.equal(getEmailStatus("ar", "SHIPPED"), "\u062a\u0645 \u0627\u0644\u0634\u062d\u0646");
  assert.equal(getEmailStatus("en", "SHIPPED"), "Shipped");
  assert.match(source("lib/email/customer-status-update.ts"), /getEmailStatus/);
  assert.match(source("scripts/email-preview.mjs"), /customer-order-received-ar\.html/);
});

test("WhatsApp reuses the email translation source and honors the order locale", () => {
  const whatsapp = source("lib/whatsapp-message.ts");
  assert.match(whatsapp, /getEmailCopy\(locale\)/);
  assert.match(whatsapp, /order\.locale === "en" \? "en" : "ar"/);
  assert.ok(getEmailCopy("ar").whatsappGreeting("\u0645\u0631\u064a\u0645", "POTION").includes("POTION"));
});

test("RTL dashboard line chart reverses its readable date axis and dashboard digits remain Western", () => {
  const chart = source("components/admin/dashboard/DashboardCharts.tsx");
  assert.match(chart, /<XAxis reversed=\{isArabic\}/);
  assert.match(chart, /slice\(5\)/);
  assert.doesNotMatch(chart, /toLocaleString\(["']ar/);
});
