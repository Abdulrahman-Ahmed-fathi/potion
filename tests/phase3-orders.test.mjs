import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { register } from "node:module";
import { pathToFileURL } from "node:url";

const ROOT = process.cwd();

const loaderSource = `
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = ${JSON.stringify(ROOT)};

function resolveTs(base) {
  for (const c of [base, base + ".ts", base + ".tsx", path.join(base, "index.ts")]) {
    if (fs.existsSync(c) && fs.statSync(c).isFile()) return pathToFileURL(c).href;
  }
  return null;
}

export async function resolve(specifier, context, nextResolve) {
  if (specifier === "server-only") return { shortCircuit: true, url: "data:text/javascript,export%20{}" };
  if (specifier.startsWith("@/")) {
    const r = resolveTs(path.join(ROOT, specifier.slice(2)));
    if (r) return { shortCircuit: true, url: r };
  }
  if ((specifier.startsWith("./") || specifier.startsWith("../")) && context.parentURL?.startsWith("file:")) {
    const dir = path.dirname(fileURLToPath(context.parentURL));
    const r = resolveTs(path.resolve(dir, specifier));
    if (r) return { shortCircuit: true, url: r };
  }
  return nextResolve(specifier, context);
}
`;

register(`data:text/javascript,${encodeURIComponent(loaderSource)}`);

const {
  buildPhoneSearchVariants,
  computeShippingPreview,
  courierNameSchema,
  shouldSendStatusEmail,
  trackingNumberSchema,
} = await import(pathToFileURL(path.join(ROOT, "lib/orders-helpers.ts")).href);
const { buildCustomerStatusUpdateEmail } = await import(
  pathToFileURL(path.join(ROOT, "lib/email/customer-status-update.ts")).href
);

test("status email trigger: only CONFIRMED, SHIPPED, DELIVERED, CANCELLED when setting is enabled", () => {
  for (const s of ["CONFIRMED", "SHIPPED", "DELIVERED", "CANCELLED"]) {
    assert.equal(shouldSendStatusEmail(s, true), true);
    assert.equal(shouldSendStatusEmail(s, false), false);
  }
  for (const s of ["PENDING", "PROCESSING"]) {
    assert.equal(shouldSendStatusEmail(s, true), false);
  }
});

test("status email: failure never rolls back status change (runs post-commit)", () => {
  const statusRouteSrc = fs.readFileSync(
    path.join(ROOT, "app/api/admin/orders/[id]/status/route.ts"),
    "utf8"
  );
  const txEndIdx = statusRouteSrc.indexOf("}, { maxWait: 10000, timeout: 30000 });");
  const emailIdx = statusRouteSrc.indexOf("dispatchStatusEmailAfterCommit(");
  assert.ok(txEndIdx > 0 && emailIdx > txEndIdx, "Email must be sent AFTER $transaction commits");

  const dispatchSrc = fs.readFileSync(
    path.join(ROOT, "lib/email/status-dispatch.ts"),
    "utf8"
  );
  assert.equal(dispatchSrc.includes("sendOrderStatusEmail("), true);
  assert.equal(dispatchSrc.includes("emailStatus = \"failed\""), true);
});

test("courier fields: trim, enforce max length, and reject HTML", () => {
  assert.equal(courierNameSchema.parse("  Bosta  "), "Bosta");
  assert.equal(trackingNumberSchema.parse("  TRK-9911  "), "TRK-9911");
  assert.equal(courierNameSchema.safeParse("<script>alert(1)</script>").success, false);
  assert.equal(trackingNumberSchema.safeParse("TRK<b>1</b>").success, false);
  assert.equal(courierNameSchema.safeParse("A".repeat(81)).success, false);
  assert.equal(trackingNumberSchema.safeParse("1".repeat(101)).success, false);
});

test("phone search normalization: handles spaces, dashes, +20 and 0020 prefixes", () => {
  const v1 = buildPhoneSearchVariants("+20 100-123 4567");
  assert.equal(v1.includes("01001234567"), true);
  assert.equal(v1.includes("1001234567"), true);
  assert.equal(v1.includes("+201001234567"), true);

  const v2 = buildPhoneSearchVariants("0020 100 123 4567");
  assert.equal(v2.includes("01001234567"), true);

  const v3 = buildPhoneSearchVariants("0100-123-4567");
  assert.equal(v3.includes("01001234567"), true);
  assert.equal(v3.includes("+201001234567"), true);
});

test("shipping fee edit preview: calculates old, new, and difference", () => {
  const p = computeShippingPreview({
    total: 500,
    discount: 50,
    oldShippingFee: 60,
    newShippingFee: 85,
  });
  assert.deepEqual(p, { oldAmountDue: 510, newAmountDue: 535, difference: 25 });
});

test("delivery slip permission: blocked when enableDeliverySheet is false", () => {
  const slipSrc = fs.readFileSync(
    path.join(ROOT, "app/(admin)/admin/orders/[id]/slip/page.tsx"),
    "utf8"
  );
  assert.equal(slipSrc.includes("if (!settings.enableDeliverySheet || !order)"), true);
  assert.equal(slipSrc.includes("notFound()"), true);
});

test("Arabic shipped status email includes translated courier details and RTL metadata", () => {
  const email = buildCustomerStatusUpdateEmail({
    order: {
      locale: "ar",
      orderNumber: "POT-20261207-001",
      firstName: "Nour",
      lastName: "Ali",
      total: 400,
      discount: 0,
      shippingFee: 50,
      courierName: "Bosta <Express>",
      trackingNumber: "TRK-12345",
      shippedAt: new Date("2026-12-07T10:00:00Z"),
    },
    status: "SHIPPED",
    siteUrl: "https://potionstore.com",
    storeName: "POTION",
  });
  assert.equal(email.html.includes("Bosta &lt;Express&gt;"), true);
  assert.equal(email.html.includes("TRK-12345"), true);
  assert.equal(email.text.includes("TRK-12345"), true);
  assert.equal(email.html.includes('lang="ar-EG" dir="rtl"'), true);
  assert.equal(email.html.includes("شركة الشحن"), true);
  assert.equal(email.text.includes("رقم التتبع"), true);
  assert.match(email.subject, /شحن/);
});

test("orders list rows include call link, WhatsApp link, waiting time, and oldest-first sort", () => {
  const tableSrc = fs.readFileSync(
    path.join(ROOT, "components/admin/orders/OrdersTable.tsx"),
    "utf8"
  );
  assert.ok(tableSrc.includes("href={`tel:${order.phone}`}"), "OrdersTable must include tel: call link");
  assert.ok(tableSrc.includes("buildWhatsAppOrderLink("), "OrdersTable must include WhatsApp link");
  assert.ok(tableSrc.includes("formatRelativeTime(order.createdAt)"), "OrdersTable must show waiting time");
  assert.ok(tableSrc.includes("order.isPendingLong"), "OrdersTable must highlight long-waiting orders");

  const filtersSrc = fs.readFileSync(
    path.join(ROOT, "components/admin/orders/OrderFilters.tsx"),
    "utf8"
  );
  assert.ok(filtersSrc.includes('value="createdAt_asc"'), "OrderFilters must include oldest-first sort option");

  const pageSrc = fs.readFileSync(
    path.join(ROOT, "app/(admin)/admin/orders/page.tsx"),
    "utf8"
  );
  assert.ok(pageSrc.includes('if (sort === "createdAt_asc") orderBy = { createdAt: "asc" }'));

  const apiSrc = fs.readFileSync(
    path.join(ROOT, "app/api/admin/orders/route.ts"),
    "utf8"
  );
  assert.ok(apiSrc.includes('"createdAt_asc"'));
  assert.ok(apiSrc.includes('if (sort === "createdAt_asc") orderBy = { createdAt: "asc" }'));
});

test("nodemailer sets 8s connection, greeting, and socket timeouts", () => {
  const senderSrc = fs.readFileSync(
    path.join(ROOT, "lib/email/sender.ts"),
    "utf8"
  );
  assert.ok(senderSrc.includes("connectionTimeout: 8000"));
  assert.ok(senderSrc.includes("greetingTimeout: 8000"));
  assert.ok(senderSrc.includes("socketTimeout: 8000"));
});

test("no status email is sent twice for one transition (atomic CAS + statusChanged guard)", () => {
  const statusRouteSrc = fs.readFileSync(
    path.join(ROOT, "app/api/admin/orders/[id]/status/route.ts"),
    "utf8"
  );
  assert.ok(
    statusRouteSrc.includes("where: { id: params.id, status: existing.status }"),
    "status route must use atomic CAS on existing.status"
  );
  assert.match(
    statusRouteSrc,
    /statusChanged\s*\?\s*await dispatchStatusEmailAfterCommit\(/,
    "status route must only dispatch email when statusChanged is true"
  );

  const confirmRouteSrc = fs.readFileSync(
    path.join(ROOT, "app/api/admin/orders/[id]/confirm/route.ts"),
    "utf8"
  );
  assert.ok(
    confirmRouteSrc.includes("where: { id: params.id, status: order.status }"),
    "confirm route must use atomic CAS on order.status"
  );
  assert.match(
    confirmRouteSrc,
    /statusTransitioned\s*\?\s*await dispatchStatusEmailAfterCommit\(/,
    "confirm route must only dispatch email when PENDING -> CONFIRMED actually transitioned"
  );
});
