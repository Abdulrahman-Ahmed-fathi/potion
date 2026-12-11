import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { register } from "node:module";

const ROOT = process.cwd();
const loaderCode = `
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const ROOT = ${JSON.stringify(ROOT)};

export async function resolve(specifier, context, nextResolve) {
  if (specifier === "server-only") return { shortCircuit: true, url: "data:text/javascript,export%20{}" };
  let target = specifier;
  if (specifier.startsWith("@/")) {
    target = path.join(ROOT, specifier.slice(2));
  } else if (specifier.startsWith(".") && context.parentURL) {
    const parentPath = decodeURIComponent(new URL(context.parentURL).pathname).replace(/^\\/([A-Za-z]:)/, "$1");
    target = path.resolve(path.dirname(parentPath), specifier);
  } else {
    return nextResolve(specifier, context);
  }

  for (const cand of [target, target + ".ts", target + ".tsx", path.join(target, "index.ts")]) {
    if (fs.existsSync(cand) && fs.statSync(cand).isFile()) {
      return nextResolve(pathToFileURL(cand).href, context);
    }
  }
  return nextResolve(specifier, context);
}
`;
register(`data:text/javascript;base64,${Buffer.from(loaderCode).toString("base64")}`, import.meta.url);

const { renderSafeMarkdown } = await import("../lib/markdown.ts");
const { DEFAULT_POLICY_SEEDS, POLICY_SLUGS } = await import("../lib/policies.ts");
const { formatDeliveryRange } = await import("../lib/shipping-types.ts");
const { shippingRatesSchema } = await import("../lib/validations.ts");
const { buildCustomerOrderReceivedEmail } = await import("../lib/email/customer-order-received.ts");
const { buildOwnerNewOrderEmail } = await import("../lib/email/owner-new-order.ts");

test("policy sanitiser: escapes <script> and raw HTML, never passing executable tags", () => {
  const malicious = [
    "# Title",
    "<script>alert('xss')</script>",
    '<img src="x" onerror="alert(1)" />',
    "[click](javascript:alert(1))",
    "[safe](https://example.com)",
    "- **Bold** item",
  ].join("\n");

  const html = renderSafeMarkdown(malicious);
  assert.ok(!html.includes("<script>"), "Raw <script> tag must never appear");
  assert.ok(html.includes("&lt;script&gt;"), "<script> must be HTML-escaped");
  assert.ok(!html.includes("<img"), "Raw <img> tag must never appear");
  assert.ok(!html.includes("javascript:"), "javascript: links must be stripped");
  assert.ok(html.includes('href="https://example.com"'), "https:// links remain allowed");
  assert.ok(html.includes("<strong>Bold</strong>"), "Markdown bold renders");
});

test("policy seeds: all 4 slugs exist in English and Arabic and are marked as Draft", () => {
  assert.deepEqual([...POLICY_SLUGS], ["shipping", "returns", "privacy", "terms"]);
  for (const slug of POLICY_SLUGS) {
    const seed = DEFAULT_POLICY_SEEDS[slug];
    assert.ok(seed.bodyEn.includes("Draft"), `${slug} English seed must be marked Draft`);
    assert.ok(seed.bodyAr.includes("مسودة"), `${slug} Arabic seed must be marked Draft`);
  }
});

test("brands & categories delete guard and transactional move", () => {
  const brandRoute = fs.readFileSync(
    path.join(ROOT, "app/api/admin/brands/[id]/route.ts"),
    "utf8"
  );
  assert.ok(brandRoute.includes("requiresMove: true"), "Brand DELETE must return requiresMove when products exist");
  assert.ok(brandRoute.includes("prisma.$transaction"), "Brand move+delete must run in a transaction");
  assert.ok(brandRoute.includes("tx.product.updateMany"), "Brand move must reassign products inside tx");

  const catRoute = fs.readFileSync(
    path.join(ROOT, "app/api/admin/categories/[id]/route.ts"),
    "utf8"
  );
  assert.ok(catRoute.includes("requiresMove: true"), "Category DELETE must return requiresMove when products exist");
  assert.ok(catRoute.includes("prisma.$transaction"), "Category move+delete must run in a transaction");
  assert.ok(catRoute.includes("tx.product.updateMany"), "Category move must reassign products inside tx");
});

test("shipping day range: formats min/max days, validates min <= max, and appears in confirmation email", () => {
  assert.equal(formatDeliveryRange(2, 4), "Delivery in 2-4 days");
  assert.equal(formatDeliveryRange(1, 1), "Delivery in 1 day");
  assert.equal(formatDeliveryRange(null, null), null);

  const bad = shippingRatesSchema.safeParse({
    rates: [{ governorate: "Cairo", fee: 60, minDays: 5, maxDays: 2, isActive: true }],
  });
  assert.equal(bad.success, false, "minDays > maxDays must be rejected");

  const good = shippingRatesSchema.safeParse({
    rates: [{ governorate: "Cairo", fee: 60, minDays: 2, maxDays: 4, isActive: true }],
  });
  assert.equal(good.success, true);

  const email = buildCustomerOrderReceivedEmail({
    order: {
      orderNumber: "POT-20261207-999",
      firstName: "Nour",
      phone: "01001234567",
      email: "nour@example.com",
      address: "12 Nile St",
      city: "Maadi",
      governorate: "Cairo",
      subtotal: 500,
      discount: 0,
      total: 500,
      shippingFee: 60,
      items: [{ name: "Oud", quantity: 1, price: 500 }],
    },
    deliveryEstimate: "Delivery in 2-4 days",
    siteUrl: "https://potionstore.com",
  });
  assert.ok(email.html.includes("Delivery in 2-4 days"));
});

test("messages API & UI support NEW, REPLIED, ARCHIVED statuses and search", () => {
  const msgRoute = fs.readFileSync(path.join(ROOT, "app/api/admin/messages/route.ts"), "utf8");
  assert.ok(msgRoute.includes('"NEW", "REPLIED", "ARCHIVED"'));
  assert.ok(msgRoute.includes("where.OR"));

  const msgClient = fs.readFileSync(
    path.join(ROOT, "components/admin/messages/MessagesClient.tsx"),
    "utf8"
  );
  assert.ok(msgClient.includes("mailto:"));
  assert.ok(msgClient.includes("https://wa.me/"));
  assert.ok(msgClient.includes("ARCHIVED"));
});

test("markdown safety: blocks javascript:, mixed case, tab-split, data:, encoded links, images, and http:; adds rel=noopener noreferrer nofollow", () => {
  const cases = [
    "[x](javascript:alert(1))",
    "[x](JaVaScRiPt:alert(1))",
    "[x](java\tscript:alert(1))",
    "[x](data:text/html,<script>alert(1)</script>)",
    "[x](&#106;avascript:alert(1))",
    "[x](%6aavascript:alert(1))",
    "[x](http://insecure.example.com)",
    "![img](https://example.com/pic.png)",
    '<img src="x" onerror="alert(1)">',
  ];
  const html = renderSafeMarkdown(cases.join("\n"));
  assert.ok(!html.includes("<a "), "No unsafe URL scheme may render as an <a> tag");
  assert.ok(!html.includes("<img"), "No <img> tag may ever render");
  assert.ok(html.includes("&lt;img"), "Raw <img tag must be HTML-escaped");

  const allowed = renderSafeMarkdown(
    [
      "[site](https://potionstore.com)",
      "[mail](mailto:support@potionstore.com)",
      "[call](tel:+201001234567)",
      "[rel](/products)",
    ].join("\n")
  );
  assert.ok(allowed.includes('href="https://potionstore.com" rel="noopener noreferrer nofollow"'));
  assert.ok(allowed.includes('href="mailto:support@potionstore.com" rel="noopener noreferrer nofollow"'));
  assert.ok(allowed.includes('href="tel:+201001234567" rel="noopener noreferrer nofollow"'));
  assert.ok(allowed.includes('href="/products" rel="noopener noreferrer nofollow"'));
});

test("policy isPublished: schema defaults false, public page 404s when unpublished, footer hides unpublished", () => {
  const schema = fs.readFileSync(path.join(ROOT, "prisma/schema.prisma"), "utf8");
  assert.ok(schema.includes("isPublished Boolean  @default(false)"));

  const publicPage = fs.readFileSync(
    path.join(ROOT, "app/(store)/[locale]/policies/[slug]/page.tsx"),
    "utf8"
  );
  assert.ok(publicPage.includes("!policy.isPublished"));
  assert.ok(publicPage.includes("notFound()"));

  const footer = fs.readFileSync(path.join(ROOT, "components/store/Footer.tsx"), "utf8");
  assert.ok(footer.includes("publishedPolicySlugs"));
});

test("ownerNotificationEmail is passed from orders route to email sender", () => {
  const ordersRoute = fs.readFileSync(path.join(ROOT, "app/api/orders/route.ts"), "utf8");
  assert.ok(ordersRoute.includes("ownerNotificationEmail: settings.ownerNotificationEmail"));
  const sender = fs.readFileSync(path.join(ROOT, "lib/email/sender.ts"), "utf8");
  assert.ok(sender.includes("options?.ownerNotificationEmail?.trim() || process.env.ADMIN_EMAIL"));
});

test("Arabic order receipt and owner email honor the order locale in HTML and plain text", () => {
  const order = {
    locale: "ar",
    id: "order-1",
    orderNumber: "POT-20261211-001",
    firstName: "Mariam",
    lastName: "Ali",
    phone: "01001234567",
    email: "mariam@example.com",
    address: "12 Nile St",
    city: "Maadi",
    governorate: "Cairo",
    subtotal: 500,
    discount: 0,
    total: 500,
    shippingFee: 60,
    items: [{ name: "Oud", quantity: 1, price: 500 }],
  };
  const customer = buildCustomerOrderReceivedEmail({ order, siteUrl: "https://potionstore.com" });
  const owner = buildOwnerNewOrderEmail({ order, siteUrl: "https://potionstore.com" });
  for (const email of [customer, owner]) {
    assert.match(email.html, /lang="ar-EG" dir="rtl"/);
    assert.match(email.html, /Cairo, Tahoma, Arial, sans-serif/);
    assert.match(email.text, /رقم الطلب/);
  }
  assert.match(customer.subject, /تم استلام طلبك/);
  assert.match(owner.subject, /طلب جديد/);
  assert.match(customer.text, /الدفع عند الاستلام/);
});
