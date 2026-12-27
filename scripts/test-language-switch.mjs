import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const root = process.cwd();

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

function loadDotenv() {
  try {
    require("dotenv").config({ path: path.join(root, ".env") });
  } catch {
    /* optional */
  }
}

const BASE = process.env.RTL_AUDIT_BASE || "http://localhost:3000";
const CHROME = process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe";

async function main() {
  loadDotenv();
  const { chromium } = loadPlaywright();
  const browser = await chromium.launch({
    headless: true,
    executablePath: fs.existsSync(CHROME) ? CHROME : undefined,
  });

  // 1. Storefront language switch: preserve path, query string, cart, scroll, dir/lang, CLS < 0.1
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await context.route("**/api/csp-report", (r) => r.fulfill({ status: 204, body: "" }));
  await context.addInitScript(() => {
    window.__cls = 0;
    try {
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (!entry.hadRecentInput) window.__cls += entry.value;
        }
      }).observe({ type: "layout-shift", buffered: true });
    } catch {
      /* unsupported */
    }
  });

  const page = await context.newPage();
  await page.goto(`${BASE}/en/products?type=PERFUME`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForTimeout(800);

  // Seed cart in localStorage
  await page.evaluate(() => {
    localStorage.setItem(
      "potion-cart",
      JSON.stringify({
        state: { items: [{ productId: "test-id", variantId: "v1", size: "100ml", name: "Test", price: 100, imageUrl: "", quantity: 2, slug: "test", stock: 5 }] },
        version: 0,
      })
    );
    window.scrollTo(0, 350);
  });
  await page.waitForTimeout(200);
  const scrollBefore = await page.evaluate(() => window.scrollY);
  assert.ok(scrollBefore >= 300, `Expected scroll >= 300, got ${scrollBefore}`);

  // Header switcher in EN should say "العربية"
  const switchBtn = page.getByRole("button", { name: "Switch language to العربية" });
  assert.equal(await switchBtn.textContent(), "العربية");

  await switchBtn.click();
  await page.waitForURL("**/products?type=PERFUME", { timeout: 15000 });
  await page.waitForTimeout(800);

  const afterAr = await page.evaluate(() => ({
    url: location.pathname + location.search,
    lang: document.documentElement.lang,
    dir: document.documentElement.dir,
    cart: localStorage.getItem("potion-cart"),
    scrollY: window.scrollY,
    cls: window.__cls || 0,
  }));

  assert.equal(afterAr.url, "/products?type=PERFUME");
  assert.equal(afterAr.lang, "ar");
  assert.equal(afterAr.dir, "rtl");
  assert.ok(afterAr.cart && afterAr.cart.includes("test-id"), "Cart should be preserved across switch");
  assert.ok(afterAr.scrollY >= 250, `Scroll should be preserved (got ${afterAr.scrollY})`);
  assert.ok(afterAr.cls < 0.1, `CLS should be < 0.1, got ${afterAr.cls}`);

  // Header switcher in AR should say "English"
  const switchBackBtn = page.getByRole("button", { name: "Switch language to English" });
  assert.equal(await switchBackBtn.textContent(), "English");

  // Footer switcher shows both العربية | English
  const footerAr = page.locator("footer button[lang='ar']");
  const footerEn = page.locator("footer button[lang='en']");
  assert.equal((await footerAr.textContent())?.trim(), "العربية");
  assert.equal((await footerEn.textContent())?.trim(), "English");

  console.log("[PASS] Storefront LanguageSwitcher:", afterAr);
  await context.close();

  // 2. Admin Profile language select options
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  if (email && password) {
    const adminCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await adminCtx.route("**/api/csp-report", (r) => r.fulfill({ status: 204, body: "" }));
    const adminPage = await adminCtx.newPage();
    await adminPage.goto(`${BASE}/login`, { waitUntil: "domcontentloaded", timeout: 60000 });
    await adminPage.locator("#email").fill(email);
    await adminPage.locator("#password").fill(password);
    await adminPage.locator('button[type="submit"]').click();
    await adminPage.waitForURL("**/admin**", { timeout: 30000 });
    await adminPage.goto(`${BASE}/admin/profile`, { waitUntil: "domcontentloaded", timeout: 60000 });
    await adminPage.waitForTimeout(500);

    const options = await adminPage.locator("select option").allTextContents();
    assert.deepEqual(options, ["العربية", "English"], "Admin profile language options must always be in their own script");
    console.log("[PASS] Admin profile language options:", options);
    await adminCtx.close();
  }

  await browser.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
