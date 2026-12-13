import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const root = process.cwd();
const outDir = path.join(root, "docs/rtl-audit");
fs.mkdirSync(outDir, { recursive: true });

function loadPlaywright() {
  const candidates = [
    "playwright",
    path.join(process.env.LOCALAPPDATA || "", "npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright"),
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

function loadSharp() {
  try {
    return require("sharp");
  } catch {
    return null;
  }
}

const WIDTHS = [360, 390, 768, 1024, 1440];
const BASE = process.env.RTL_AUDIT_BASE || "http://localhost:3000";
const CHROME = process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe";

function storePath(locale, route) {
  if (locale === "ar") return route === "/" ? "/" : route;
  return route === "/" ? "/en" : `/en${route}`;
}

async function waitReady(page) {
  await page.waitForLoadState("domcontentloaded");
  await page.waitForTimeout(500);
}

async function metrics(page) {
  return page.evaluate(() => {
    const html = document.documentElement;
    const body = document.body;
    const overflow = html.scrollWidth > innerWidth + 2 || body.scrollWidth > innerWidth + 2;
    const tiny = [];
    const spaced = [];
    const clipped = [];
    const walker = document.querySelectorAll("h1,h2,h3,h4,p,span,a,button,label,th,td,li");
    const isAr = html.lang === "ar" || html.dir === "rtl";
    for (const el of walker) {
      const cs = getComputedStyle(el);
      const text = (el.textContent || "").trim();
      if (!text) continue;
      const fs = parseFloat(cs.fontSize);
      if (isAr && fs && fs < 12 && text.length > 1) tiny.push({ tag: el.tagName, fs, text: text.slice(0, 40) });
      const ls = parseFloat(cs.letterSpacing);
      if (isAr && ls > 1 && /[\u0600-\u06FF]/.test(text)) {
        spaced.push({ tag: el.tagName, ls, transform: cs.textTransform, text: text.slice(0, 40) });
      }
      if (el.scrollWidth > el.clientWidth + 2 && cs.overflowX === "hidden") {
        clipped.push({ tag: el.tagName, text: text.slice(0, 40) });
      }
    }
    return {
      lang: html.lang,
      dir: html.dir,
      overflow,
      scrollWidth: Math.max(html.scrollWidth, body.scrollWidth),
      innerWidth,
      fontFamily: getComputedStyle(body).fontFamily,
      tiny: tiny.slice(0, 8),
      spaced: spaced.slice(0, 8),
      clipped: clipped.slice(0, 8),
    };
  });
}

async function stitch(enBuf, arBuf, dest, width) {
  const sharp = loadSharp();
  if (!enBuf || !arBuf || !sharp) {
    if (enBuf || arBuf) fs.writeFileSync(dest, enBuf || arBuf);
    return;
  }
  const left = sharp(enBuf);
  const right = sharp(arBuf);
  const lm = await left.metadata();
  const rm = await right.metadata();
  const h = Math.max(lm.height || 1, rm.height || 1);
  const lw = lm.width || width;
  const rw = rm.width || width;
  const bg = { r: 250, g: 248, b: 245 };
  await sharp({
    create: { width: lw + rw + 16, height: h, channels: 3, background: { r: 30, g: 20, b: 22 } },
  })
    .composite([
      { input: await left.extend({ bottom: Math.max(0, h - (lm.height || h)), background: bg }).png().toBuffer(), left: 0, top: 0 },
      { input: await right.extend({ bottom: Math.max(0, h - (rm.height || h)), background: bg }).png().toBuffer(), left: lw + 16, top: 0 },
    ])
    .png()
    .toFile(dest);
}

async function discover(browser) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await context.route("**/api/csp-report", (r) => r.fulfill({ status: 204, body: "" }));
  const page = await context.newPage();
  await page.goto(BASE + "/", { waitUntil: "domcontentloaded", timeout: 60000 });
  await waitReady(page);
  const data = await page.evaluate(async () => {
    const abs = (href) => {
      try {
        return new URL(href, location.origin).pathname.replace(/^\/en/, "") || "/";
      } catch {
        return null;
      }
    };
    const product = [...document.querySelectorAll('a[href*="/products/"]')]
      .map((a) => abs(a.href))
      .find((p) => p && p.split("/").length >= 3 && !p.includes("phase7-nonexistent"));
    const brand = [...document.querySelectorAll('a[href*="/brands/"]')]
      .map((a) => abs(a.href))
      .find((p) => p && p.split("/").length >= 3);
    let products = [];
    try {
      products = await (await fetch("/api/products")).json();
    } catch {
      products = [];
    }
    const first = Array.isArray(products) ? products.find((p) => p.slug) : null;
    const variant = first?.variants?.[0];
    return {
      product: product || (first ? `/products/${first.slug}` : "/products"),
      brand: brand || "/brands",
      productId: first?.id || null,
      variantId: variant?.id || null,
      productName: first?.name || "Product",
      productNameAr: first?.nameAr || first?.name || "منتج",
      price: variant?.price || first?.price || 100,
      imageUrl: first?.imageUrl || "",
      slug: first?.slug || "",
    };
  });
  await context.close();
  return data;
}

function cartInit(fixture) {
  return (data) => {
    if (!data.productId) return;
    localStorage.setItem(
      "potion-cart",
      JSON.stringify({
        state: {
          items: [
            {
              productId: data.productId,
              variantId: data.variantId || "audit-variant",
              size: "100ml",
              name: data.productName,
              nameAr: data.productNameAr,
              price: data.price,
              imageUrl: data.imageUrl,
              quantity: 1,
              slug: data.slug,
              stock: 5,
            },
          ],
        },
        version: 0,
      })
    );
  };
}

async function shot(page, screen, locale, width) {
  const buf = await page.screenshot({ fullPage: true, animations: "disabled" });
  fs.writeFileSync(path.join(outDir, `raw-${screen}-${locale}-${width}.png`), buf);
  return buf;
}

async function main() {
  loadDotenv();
  const { chromium } = loadPlaywright();
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) throw new Error("admin credentials missing from environment");

  const browser = await chromium.launch({
    headless: true,
    executablePath: fs.existsSync(CHROME) ? CHROME : undefined,
  });
  const fixture = await discover(browser);
  const results = [];

  const storeScreens = [
    ["home", "/"],
    ["catalog", "/products"],
    ["product", fixture.product],
    ["brands", "/brands"],
    ["brand-page", fixture.brand],
    ["bundles", "/bundles"],
    ["bundle", "/bundles"],
    ["cart", "/cart"],
    ["checkout", "/checkout"],
    ["order-success", "/order-success"],
    ["order-tracking", "/order-status"],
    ["wishlist", "/wishlist"],
    ["about", "/about"],
    ["contact", "/about"],
    ["policy-shipping", "/policies/shipping"],
    ["policy-returns", "/policies/returns"],
    ["policy-privacy", "/policies/privacy"],
    ["policy-terms", "/policies/terms"],
    ["404", "/products/rtl-audit-missing-slug"],
  ];

  for (const locale of ["en", "ar"]) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await context.route("**/api/csp-report", (r) => r.fulfill({ status: 204, body: "" }));
    await context.addInitScript(cartInit(fixture), fixture);
    const page = await context.newPage();
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 900 });
      for (const [screen, route] of storeScreens) {
        try {
          await page.goto(BASE + storePath(locale, route), { waitUntil: "domcontentloaded", timeout: 60000 });
          await waitReady(page);
          if (screen === "contact") {
            await page.locator("form, textarea").last().scrollIntoViewIfNeeded().catch(() => {});
          }
          const m = await metrics(page);
          await shot(page, screen, locale, width);
          results.push({ screen, locale, width, ...m });
        } catch (error) {
          results.push({ screen, locale, width, error: error.message });
        }
      }
      if (width <= 768) {
        try {
          await page.goto(BASE + storePath(locale, "/"), { waitUntil: "domcontentloaded", timeout: 60000 });
          await waitReady(page);
          const cartName = locale === "ar" ? "عرض سلة التسوق" : "View Shopping Cart";
          await page.getByRole("button", { name: cartName }).first().click();
          await page.waitForTimeout(400);
          const mDrawer = await metrics(page);
          await shot(page, "cart-drawer", locale, width);
          results.push({ screen: "cart-drawer", locale, width, ...mDrawer });
          await page.getByRole("dialog").getByRole("button", { name: locale === "ar" ? "إغلاق" : "Close" }).click();
          await page.waitForTimeout(400);
          const navName = locale === "ar" ? "فتح قائمة التنقل" : "Open navigation menu";
          await page.getByRole("button", { name: navName }).first().click();
          await page.waitForTimeout(400);
          const mNav = await metrics(page);
          await shot(page, "mobile-nav", locale, width);
          results.push({ screen: "mobile-nav", locale, width, ...mNav });
        } catch (error) {
          results.push({ screen: "overlays", locale, width, error: error.message });
        }
      }
      console.log("store", locale, width);
    }
    await context.close();
  }

  const pairScreens = [...storeScreens.map((s) => s[0]), "cart-drawer", "mobile-nav"];
  for (const screen of pairScreens) {
    for (const width of WIDTHS) {
      const en = path.join(outDir, `raw-${screen}-en-${width}.png`);
      const ar = path.join(outDir, `raw-${screen}-ar-${width}.png`);
      if (fs.existsSync(en) && fs.existsSync(ar)) {
        await stitch(fs.readFileSync(en), fs.readFileSync(ar), path.join(outDir, `${screen}-${width}.png`), width);
      }
    }
  }

  async function captureAdmin(roleLabel) {
    let originalAdminLocale = null;
    for (const locale of ["en", "ar"]) {
      const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      await context.route("**/api/csp-report", (r) => r.fulfill({ status: 204, body: "" }));
      const page = await context.newPage();
      await page.goto(BASE + "/login", { waitUntil: "domcontentloaded", timeout: 60000 });
      await page.evaluate((next) => {
        document.cookie = `ADMIN_LOCALE=${next}; Path=/; Max-Age=31536000; SameSite=Lax`;
      }, locale);
      await page.reload({ waitUntil: "domcontentloaded" });
      await waitReady(page);
      await shot(page, "admin-login", locale, 1440);
      await page.locator("#email").fill(email);
      await page.locator("#password").fill(password);
      await page.locator('button[type="submit"]').click();
      await page.waitForURL("**/admin**", { timeout: 30000 });
      await waitReady(page);
      if (originalAdminLocale === null) {
        const profileResponse = await page.request.get(BASE + "/api/admin/profile").catch(() => null);
        if (profileResponse?.ok()) {
          const profile = await profileResponse.json().catch(() => ({}));
          originalAdminLocale = profile.locale === "en" ? "en" : "ar";
        }
      }
      await page
        .request.patch(BASE + "/api/admin/profile", {
          data: { action: "locale", locale },
          headers: { "Content-Type": "application/json" },
        })
        .catch(() => {});
      await page.reload({ waitUntil: "domcontentloaded" });
      await waitReady(page);

      const orderHref = await page.evaluate(() => {
        const link = [...document.querySelectorAll('a[href^="/admin/orders/"]')].map((a) => a.getAttribute("href")).find((h) => h && /\/admin\/orders\/[^/?]+/.test(h));
        return link || "/admin/orders";
      });
      const productHref = await page.evaluate(() => {
        const link = [...document.querySelectorAll('a[href*="/admin/products/"]')].map((a) => a.getAttribute("href")).find((h) => h && h.includes("/edit"));
        return link || "/admin/products/new";
      });

      const screens = [
        ["admin-dashboard", "/admin"],
        ["admin-orders", "/admin/orders"],
        ["admin-order-detail", orderHref],
        ["admin-products", "/admin/products"],
        ["admin-product-form", productHref],
        ["admin-bundles", "/admin/products?type=BUNDLE"],
        ["admin-brands", "/admin/brands"],
        ["admin-categories", "/admin/categories"],
        ["admin-shipping", "/admin/shipping"],
        ["admin-messages", "/admin/messages"],
        ["admin-settings", "/admin/settings"],
        ["admin-users", "/admin/users"],
        ["admin-activity", "/admin/activity"],
        ["admin-profile", "/admin/profile"],
      ];

      for (const width of WIDTHS) {
        await page.setViewportSize({ width, height: 900 });
        for (const [screen, route] of screens) {
          try {
            await page.goto(BASE + route, { waitUntil: "domcontentloaded", timeout: 60000 });
            await waitReady(page);
            const m = await metrics(page);
            await shot(page, `${roleLabel}-${screen}`, locale, width);
            results.push({ screen, role: roleLabel, locale, width, ...m });
          } catch (error) {
            results.push({ screen, role: roleLabel, locale, width, error: error.message });
          }
        }
        if (width <= 390) {
          try {
            await page.goto(BASE + "/admin", { waitUntil: "domcontentloaded" });
            await waitReady(page);
            const more = page.locator("button").filter({ hasText: /more|المزيد/i }).first();
            if (await more.count()) await more.click();
            await page.waitForTimeout(300);
            await shot(page, `${roleLabel}-admin-mobile-sidebar`, locale, width);
          } catch (error) {
            results.push({ screen: "admin-mobile-sidebar", role: roleLabel, locale, width, error: error.message });
          }
        }
        console.log("admin", roleLabel, locale, width);
      }
      if (originalAdminLocale) {
        await page.request.patch(BASE + "/api/admin/profile", {
          data: { action: "locale", locale: originalAdminLocale },
          headers: { "Content-Type": "application/json" },
        }).catch(() => {});
      }
      await context.close();
    }

    const names = [
      "admin-login",
      "admin-dashboard",
      "admin-orders",
      "admin-order-detail",
      "admin-products",
      "admin-product-form",
      "admin-bundles",
      "admin-brands",
      "admin-categories",
      "admin-shipping",
      "admin-messages",
      "admin-settings",
      "admin-users",
      "admin-activity",
      "admin-profile",
      "admin-mobile-sidebar",
    ];
    for (const screen of names) {
      for (const width of WIDTHS) {
        const en = path.join(outDir, `raw-${roleLabel}-${screen}-en-${width}.png`);
        const ar = path.join(outDir, `raw-${roleLabel}-${screen}-ar-${width}.png`);
        const fallbackEn = path.join(outDir, `raw-${screen}-en-${width}.png`);
        const fallbackAr = path.join(outDir, `raw-${screen}-ar-${width}.png`);
        const enPath = fs.existsSync(en) ? en : fallbackEn;
        const arPath = fs.existsSync(ar) ? ar : fallbackAr;
        if (fs.existsSync(enPath) && fs.existsSync(arPath)) {
          await stitch(fs.readFileSync(enPath), fs.readFileSync(arPath), path.join(outDir, `${screen}-${width}.png`), width);
        }
      }
    }
  }

  await captureAdmin("owner");
  fs.writeFileSync(
    path.join(outDir, "capture-metrics.json"),
    JSON.stringify({ discovered: { product: fixture.product, brand: fixture.brand, hasCartFixture: Boolean(fixture.productId) }, results }, null, 2)
  );
  await browser.close();
  console.log("done", results.length);
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
