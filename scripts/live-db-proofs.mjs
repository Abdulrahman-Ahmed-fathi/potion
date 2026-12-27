import "dotenv/config";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { PrismaClient } from "@prisma/client";
import { buildCustomerStatusUpdateEmail } from "../lib/email/customer-status-update.ts";
import { buildWhatsAppMessage } from "../lib/whatsapp-message.ts";
import { buildWhatsAppUrl } from "../lib/whatsapp.ts";

const require = createRequire(import.meta.url);
const prisma = new PrismaClient();
const BASE = process.env.RTL_AUDIT_BASE || "http://localhost:3000";
const CHROME = process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe";

function loadPlaywright() {
  const candidates = [
    "playwright",
    path.join(process.env.LOCALAPPDATA || "", "npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright"),
    path.join(process.env.LOCALAPPDATA || "", "npm-cache/_npx/f0a362733743bae2/node_modules/playwright"),
  ];
  for (const c of candidates) {
    try {
      return require(c);
    } catch {
      /* next */
    }
  }
  throw new Error("playwright not found");
}

async function main() {
  const deletedIds = { orders: [], orderItems: [], orderEvents: [], stockEvents: [] };

  const product = await prisma.product.findFirst({
    where: { isActive: true, stock: { gte: 1 } },
    include: { variants: { where: { stock: { gte: 1 } }, take: 1 } },
  });
  assert.ok(product, "Need at least one active in-stock product");

  const shippingRate = await prisma.shippingRate.findFirst({ where: { isActive: true } });
  assert.ok(shippingRate, "Need at least one active shipping rate");

  const variant = product.variants[0] || null;
  const origNameAr = product.nameAr;
  const tempNameAr = "عطر اختبار حي مؤقت";

  const { chromium } = loadPlaywright();
  const browser = await chromium.launch({
    executablePath: fs.existsSync(CHROME) ? CHROME : undefined,
    headless: true,
  });

  let dbOrder = null;

  try {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();

    // 1. Admin login & product edit proof (visible on /ar and /en)
    await page.goto(`${BASE}/login`, { waitUntil: "domcontentloaded", timeout: 60000 });
    await page.fill('input[type="email"], input[name="email"]', process.env.ADMIN_EMAIL);
    await page.fill('input[type="password"], input[name="password"]', process.env.ADMIN_PASSWORD);
    await Promise.all([
      page.waitForURL((u) => !u.pathname.includes("/login"), { timeout: 20000 }),
      page.click('button[type="submit"]'),
    ]);

    const patchRes = await page.evaluate(
      async ({ id, nameAr }) => {
        const res = await fetch(`/api/admin/products/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ nameAr }),
        });
        return { status: res.status, body: await res.text() };
      },
      { id: product.id, nameAr: tempNameAr }
    );
    assert.equal(patchRes.status, 200, `PATCH /api/admin/products/${product.id} returned ${patchRes.status}: ${patchRes.body}`);

    await page.goto(`${BASE}/products/${product.slug}`, { waitUntil: "domcontentloaded", timeout: 60000 });
    await page.waitForTimeout(400);
    const arProductBody = await page.evaluate(() => document.body.innerText);
    assert.ok(arProductBody.includes(tempNameAr), "Edited Arabic product name visible on /ar");

    await page.goto(`${BASE}/en/products/${product.slug}`, { waitUntil: "domcontentloaded", timeout: 60000 });
    await page.waitForTimeout(400);
    const enProductBody = await page.evaluate(() => document.body.innerText);
    assert.ok(enProductBody.includes(product.name), "English product name preserved on /en");
    console.log(`1. Product edit proof passed on /products/${product.slug} and /en/products/${product.slug}`);

    // 2. Create Arabic order via POST /api/orders (now that product has tempNameAr)
    const orderPayload = {
      firstName: "أحمد",
      lastName: "محمود",
      phone: "01012345678",
      email: "arabic-proof@example.com",
      address: "15 شارع التحرير، الدقي",
      city: "الدقي",
      governorate: shippingRate.governorate,
      notes: "اختبار حي",
      locale: "ar",
      items: [
        {
          productId: product.id,
          variantId: variant?.id || null,
          quantity: 1,
        },
      ],
    };

    const orderRes = await fetch(`${BASE}/api/orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(orderPayload),
    });
    const orderJson = await orderRes.json();
    assert.equal(orderRes.status, 201, `Expected 201 from POST /api/orders, got ${orderRes.status}: ${JSON.stringify(orderJson)}`);
    const orderNumber = orderJson.orderNumber;
    const orderToken = orderJson.token;
    assert.ok(orderNumber, "Order number returned");

    dbOrder = await prisma.order.findUnique({
      where: { orderNumber },
      include: { items: true, events: true },
    });
    assert.ok(dbOrder, "Order persisted in DB");
    assert.equal(dbOrder.locale, "ar", "Order.locale should be ar");
    assert.equal(dbOrder.items.length, 1);
    assert.equal(dbOrder.items[0].nameAr, tempNameAr, "OrderItem.nameAr stored");
    deletedIds.orders.push(dbOrder.id);
    deletedIds.orderItems.push(...dbOrder.items.map((i) => i.id));
    deletedIds.orderEvents.push(...dbOrder.events.map((e) => e.id));

    const stockEvents = await prisma.stockEvent.findMany({ where: { orderId: dbOrder.id } });
    deletedIds.stockEvents.push(...stockEvents.map((s) => s.id));
    console.log(`2. Arabic order verified: id=${dbOrder.id}, orderNumber=${orderNumber}, locale=${dbOrder.locale}, item.nameAr=${dbOrder.items[0].nameAr}`);

    // 3. Arabic /order-success and /order-status
    await page.goto(`${BASE}/order-success?order=${encodeURIComponent(orderNumber)}&token=${encodeURIComponent(orderToken)}`, {
      waitUntil: "domcontentloaded",
      timeout: 60000,
    });
    await page.waitForTimeout(500);
    const successText = await page.evaluate(() => ({
      lang: document.documentElement.lang,
      dir: document.documentElement.dir,
      body: document.body.innerText,
    }));
    assert.equal(successText.lang, "ar");
    assert.equal(successText.dir, "rtl");
    assert.ok(successText.body.includes(orderNumber), "Order number shown on /order-success");
    console.log("3a. Arabic /order-success verified (lang=ar, dir=rtl, orderNumber visible)");

    await page.goto(`${BASE}/order-status?order=${encodeURIComponent(orderNumber)}&phone=${encodeURIComponent("01012345678")}`, {
      waitUntil: "domcontentloaded",
      timeout: 60000,
    });
    await page.waitForTimeout(500);
    const statusText = await page.evaluate(() => ({
      lang: document.documentElement.lang,
      dir: document.documentElement.dir,
    }));
    assert.equal(statusText.lang, "ar");
    assert.equal(statusText.dir, "rtl");
    console.log("3b. Arabic /order-status verified (lang=ar, dir=rtl)");

    // 4. Status emails (AR + EN)
    const arEmail = buildCustomerStatusUpdateEmail({
      order: { ...dbOrder, locale: "ar" },
      status: "CONFIRMED",
      siteUrl: BASE,
      storeName: "POTION",
    });
    const enEmail = buildCustomerStatusUpdateEmail({
      order: { ...dbOrder, locale: "en" },
      status: "CONFIRMED",
      siteUrl: BASE,
      storeName: "POTION",
    });
    assert.ok(arEmail.html.includes('dir="rtl"'), "Arabic status email has dir=rtl");
    assert.ok(enEmail.html.includes('dir="ltr"'), "English status email has dir=ltr");
    console.log(`4. Status emails verified:\n   AR subject: ${arEmail.subject}\n   EN subject: ${enEmail.subject}`);

    // 5. WhatsApp link text
    const waMsg = buildWhatsAppMessage(
      {
        orderNumber,
        firstName: orderPayload.firstName,
        lastName: orderPayload.lastName,
        phone: orderPayload.phone,
        address: orderPayload.address,
        governorate: orderPayload.governorate,
        subtotal: dbOrder.subtotal,
        shippingFee: dbOrder.shippingFee,
        total: dbOrder.total,
        items: [{ name: product.name, size: variant?.size || null, quantity: 1, price: dbOrder.subtotal }],
      },
      "POTION"
    );
    const waUrl = buildWhatsAppUrl("201012345678", waMsg);
    assert.ok(waMsg.includes(orderNumber) && waMsg.includes("POTION"));
    assert.ok(waUrl && waUrl.startsWith("https://wa.me/"));
    console.log(`5. WhatsApp message & link verified (length=${waMsg.length}, starts with ${waUrl.slice(0, 32)}...)`);

    await ctx.close();
  } finally {
    await browser.close();
    // Restore original product nameAr
    await prisma.product.update({
      where: { id: product.id },
      data: { nameAr: origNameAr },
    });
    // Delete created test order & restore stock
    if (dbOrder) {
      await prisma.$transaction(async (tx) => {
        await tx.stockEvent.deleteMany({ where: { orderId: dbOrder.id } });
        await tx.orderEvent.deleteMany({ where: { orderId: dbOrder.id } });
        await tx.orderItem.deleteMany({ where: { orderId: dbOrder.id } });
        await tx.order.delete({ where: { id: dbOrder.id } });
        if (variant) {
          await tx.productVariant.update({ where: { id: variant.id }, data: { stock: { increment: 1 } } });
        }
        await tx.product.update({ where: { id: product.id }, data: { stock: { increment: 1 } } });
      });
      console.log("6. Restored product nameAr & deleted test DB records:", JSON.stringify(deletedIds));
    }
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
