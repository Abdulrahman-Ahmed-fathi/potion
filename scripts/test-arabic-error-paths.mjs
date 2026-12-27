import "dotenv/config";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { PrismaClient } from "@prisma/client";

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
  const product = await prisma.product.findFirst({
    where: { isActive: true, stock: { gte: 1 } },
    include: { variants: { where: { stock: { gte: 1 } }, take: 1 } },
  });
  assert.ok(product, "Need an active in-stock product");
  const variant = product.variants[0];
  assert.ok(variant, "Need an active in-stock variant");

  const rate = await prisma.shippingRate.findFirst({ where: { isActive: true } });
  assert.ok(rate, "Need an active shipping rate");

  // 1. API error code proofs
  // 1a. Invalid phone -> 400 INVALID_ORDER_DATA with phoneDigits
  const badPhoneRes = await fetch(`${BASE}/api/orders`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      firstName: "أحمد",
      lastName: "محمود",
      email: "test@example.com",
      phone: "12345",
      address: "15 شارع التحرير",
      city: "الدقي",
      governorate: rate.governorate,
      locale: "ar",
      items: [{ productId: product.id, variantId: variant.id, quantity: 1 }],
    }),
  });
  const badPhoneJson = await badPhoneRes.json();
  assert.equal(badPhoneRes.status, 400);
  assert.equal(badPhoneJson.error, "INVALID_ORDER_DATA");
  assert.ok(badPhoneJson.details?.fieldErrors?.phone?.includes("phoneDigits"));
  console.log("API 1a (invalid phone):", JSON.stringify(badPhoneJson));

  // 1b. Missing email -> 400 INVALID_ORDER_DATA with invalidEmail
  const missingEmailRes = await fetch(`${BASE}/api/orders`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      firstName: "أحمد",
      lastName: "محمود",
      email: "",
      phone: "01012345678",
      address: "15 شارع التحرير",
      city: "الدقي",
      governorate: rate.governorate,
      locale: "ar",
      items: [{ productId: product.id, variantId: variant.id, quantity: 1 }],
    }),
  });
  const missingEmailJson = await missingEmailRes.json();
  assert.equal(missingEmailRes.status, 400);
  assert.equal(missingEmailJson.error, "INVALID_ORDER_DATA");
  assert.ok(missingEmailJson.details?.fieldErrors?.email?.includes("invalidEmail"));
  console.log("API 1b (missing email):", JSON.stringify(missingEmailJson));

  // 1c. Unavailable item -> 409 ITEMS_UNAVAILABLE
  const unavailRes = await fetch(`${BASE}/api/orders`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      firstName: "أحمد",
      lastName: "محمود",
      email: "test@example.com",
      phone: "01012345678",
      address: "15 شارع التحرير",
      city: "الدقي",
      governorate: rate.governorate,
      locale: "ar",
      items: [{ productId: product.id, variantId: "nonexistent-variant-id", quantity: 1 }],
    }),
  });
  const unavailJson = await unavailRes.json();
  assert.equal(unavailRes.status, 409);
  assert.equal(unavailJson.error, "ITEMS_UNAVAILABLE");
  assert.ok(Array.isArray(unavailJson.unavailable) && unavailJson.unavailable.length === 1);
  console.log("API 1c (unavailable item):", JSON.stringify(unavailJson));

  // 1d. Changed delivery fee -> 409 SHIPPING_FEE_CHANGED
  const feeRes = await fetch(`${BASE}/api/orders`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      firstName: "أحمد",
      lastName: "محمود",
      email: "test@example.com",
      phone: "01012345678",
      address: "15 شارع التحرير",
      city: "الدقي",
      governorate: rate.governorate,
      expectedShippingFee: (rate.fee ?? 0) + 999,
      locale: "ar",
      items: [{ productId: product.id, variantId: variant.id, quantity: 1 }],
    }),
  });
  const feeJson = await feeRes.json();
  assert.equal(feeRes.status, 409);
  assert.equal(feeJson.error, "SHIPPING_FEE_CHANGED");
  assert.equal(feeJson.code, "SHIPPING_FEE_CHANGED");
  console.log("API 1d (changed delivery fee):", JSON.stringify(feeJson));

  // 1e. Rate limit -> 429 ORDER_RATE_LIMITED (via temporary RateLimit row, cleaned up immediately)
  const rateIp = "127.0.0.1";
  const rateKeys = [`order:${rateIp}`, `order-attempt:${rateIp}`];
  const createdRateIds = [];
  const futureReset = new Date(Date.now() + 5 * 60 * 1000);
  for (const key of rateKeys) {
    const row = await prisma.rateLimit.upsert({
      where: { key },
      update: { count: 999, resetAt: futureReset },
      create: { key, count: 999, resetAt: futureReset },
    });
    createdRateIds.push(row.key);
  }
  const rlRes = await fetch(`${BASE}/api/orders`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-forwarded-for": rateIp },
    body: JSON.stringify({
      firstName: "أحمد",
      lastName: "محمود",
      email: "test@example.com",
      phone: "01012345678",
      address: "15 شارع التحرير",
      city: "الدقي",
      governorate: rate.governorate,
      locale: "ar",
      items: [{ productId: product.id, variantId: variant.id, quantity: 1 }],
    }),
  });
  const rlJson = await rlRes.json();
  assert.equal(rlRes.status, 429);
  assert.equal(rlJson.error, "ORDER_RATE_LIMITED");
  console.log("API 1e (rate limit):", JSON.stringify(rlJson));

  // Clean up rate limit rows immediately before UI tests
  await prisma.rateLimit.deleteMany({ where: { key: { in: createdRateIds } } });
  console.log("Cleaned RateLimit keys:", JSON.stringify(createdRateIds));

  // 2. UI Arabic error message rendering proofs on /checkout
  const { chromium } = loadPlaywright();
  const browser = await chromium.launch({
    executablePath: fs.existsSync(CHROME) ? CHROME : undefined,
    headless: true,
  });

  try {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await ctx.addInitScript((p) => {
      localStorage.setItem(
        "potion-cart",
        JSON.stringify({
          state: {
            items: [
              {
                productId: p.productId,
                variantId: p.variantId,
                size: p.size,
                name: p.name,
                nameAr: p.nameAr || p.name,
                price: p.price,
                imageUrl: p.imageUrl,
                quantity: 1,
              },
            ],
          },
          version: 0,
        })
      );
    }, {
      productId: product.id,
      variantId: variant.id,
      size: variant.size,
      name: product.name,
      nameAr: product.nameAr,
      price: variant.price,
      imageUrl: product.imageUrl,
    });

    const page = await ctx.newPage();
    await page.goto(`${BASE}/checkout`, { waitUntil: "domcontentloaded", timeout: 60000 });
    await page.waitForTimeout(500);

    // 2a. Invalid phone + missing email on Arabic checkout form
    await page.fill("#firstName", "أحمد");
    await page.fill("#lastName", "محمود");
    await page.fill("#phone", "12345");
    await page.fill("#email", "");
    await page.fill("#city", "الدقي");
    await page.fill("#address", "15 شارع التحرير، الدور الثالث");
    await page.click('button[type="submit"]');
    await page.waitForTimeout(300);

    const uiValidationText = await page.evaluate(() => document.body.innerText);
    assert.ok(
      uiValidationText.includes("يجب أن يتكون رقم الهاتف من 11 رقمًا ويبدأ بـ 01"),
      "Arabic phone validation message must appear"
    );
    assert.ok(
      uiValidationText.includes("يرجى إدخال بريد إلكتروني صحيح"),
      "Arabic email validation message must appear"
    );
    console.log("UI 2a+2b: Invalid phone & missing email Arabic messages verified on /checkout");

    // Fix phone + email, select governorate
    await page.fill("#phone", "01012345678");
    await page.fill("#email", "arabic-proof@example.com");
    await page.locator('[role="combobox"]').first().click();
    await page.locator('[role="option"]').first().click();
    await page.waitForTimeout(200);

    // 2c. Intercept /api/orders to simulate 409 SHIPPING_FEE_CHANGED and verify Arabic UI message
    await page.route("**/api/orders", (route) =>
      route.fulfill({
        status: 409,
        contentType: "application/json",
        body: JSON.stringify({ error: "SHIPPING_FEE_CHANGED", code: "SHIPPING_FEE_CHANGED", shippingFee: 90 }),
      })
    );
    await page.click('button[type="submit"]');
    await page.waitForTimeout(400);
    const feeUiText = await page.evaluate(() => document.body.innerText);
    assert.ok(
      feeUiText.includes("تغيرت رسوم التوصيل إلى محافظتك. يرجى مراجعة الإجمالي الجديد وإرسال الطلب مرة أخرى."),
      "Arabic SHIPPING_FEE_CHANGED message must appear"
    );
    console.log("UI 2c: Changed delivery fee Arabic message verified on /checkout");

    // 2d. Simulate 429 ORDER_RATE_LIMITED and verify Arabic UI message
    await page.unroute("**/api/orders");
    await page.route("**/api/orders", (route) =>
      route.fulfill({
        status: 429,
        contentType: "application/json",
        body: JSON.stringify({ error: "ORDER_RATE_LIMITED", retryAfterMinutes: 3 }),
      })
    );
    await page.click('button[type="submit"]');
    await page.waitForTimeout(400);
    const rlUiText = await page.evaluate(() => document.body.innerText);
    assert.ok(
      rlUiText.includes("عدد الطلبات من شبكتك كبير جدًا في وقت قصير. يرجى المحاولة بعد 3 دقيقة"),
      "Arabic ORDER_RATE_LIMITED message must appear"
    );
    console.log("UI 2d: Rate limit Arabic message verified on /checkout");

    // 2e. Simulate 409 ITEMS_UNAVAILABLE (with /api/cart/validate returning no diffs -> fallback error banner)
    await page.unroute("**/api/orders");
    await page.route("**/api/cart/validate", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ results: [] }),
      })
    );
    await page.route("**/api/orders", (route) =>
      route.fulfill({
        status: 409,
        contentType: "application/json",
        body: JSON.stringify({ error: "ITEMS_UNAVAILABLE", unavailable: [] }),
      })
    );
    await page.click('button[type="submit"]');
    await page.waitForTimeout(500);
    const unavailUiText = await page.evaluate(() => document.body.innerText);
    assert.ok(
      unavailUiText.includes("بعض المنتجات في سلتك لم تعد متاحة."),
      "Arabic ITEMS_UNAVAILABLE message must appear"
    );
    console.log("UI 2e: Unavailable item Arabic message verified on /checkout");

    await ctx.close();
  } finally {
    await browser.close();
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
