import fs from "node:fs";
import path from "node:path";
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

const args = process.argv.slice(2);
function getArg(name, fallback) {
  const idx = args.indexOf(`--${name}`);
  return idx !== -1 && args[idx + 1] ? args[idx + 1] : fallback;
}

const STAGE = getArg("stage", "before");
const WIDTHS = getArg("widths", "390,1440")
  .split(",")
  .map((w) => Number(w.trim()))
  .filter(Boolean);
const ONLY_SCREENS = getArg("screens", "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);
const BASE = process.env.RTL_AUDIT_BASE || "http://localhost:3000";
const CHROME = process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const outDir = path.join(root, "docs", "arabic-final", STAGE);
fs.mkdirSync(outDir, { recursive: true });

function storePath(locale, route) {
  if (locale === "ar") return route === "/" ? "/" : route;
  return route === "/" ? "/en" : `/en${route}`;
}

async function waitReady(page) {
  await page.waitForLoadState("domcontentloaded");
  await page.waitForTimeout(600);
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

function cartInit() {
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

function wantScreen(name) {
  return ONLY_SCREENS.length === 0 || ONLY_SCREENS.includes(name);
}

async function shot(page, screen, locale, width) {
  const buf = await page.screenshot({ fullPage: true, animations: "disabled" });
  fs.writeFileSync(path.join(outDir, `${screen}-${locale}-${width}.png`), buf);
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

  const storeScreens = [
    ["home", "/"],
    ["catalog", "/products"],
    ["product", fixture.product],
    ["brands", "/brands"],
    ["brand-page", fixture.brand],
    ["bundles", "/bundles"],
    ["cart", "/cart"],
    ["checkout", "/checkout"],
    ["order-success", "/order-success"],
    ["order-tracking", "/order-status"],
    ["wishlist", "/wishlist"],
    ["about", "/about"],
    ["policy-shipping", "/policies/shipping"],
    ["policy-returns", "/policies/returns"],
    ["policy-privacy", "/policies/privacy"],
    ["policy-terms", "/policies/terms"],
    ["404", "/products/rtl-audit-missing-slug"],
  ].filter(([name]) => wantScreen(name));

  if (storeScreens.length > 0) {
    for (const locale of ["en", "ar"]) {
      const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      await context.route("**/api/csp-report", (r) => r.fulfill({ status: 204, body: "" }));
      await context.addInitScript(cartInit(), fixture);
      const page = await context.newPage();
      for (const width of WIDTHS) {
        await page.setViewportSize({ width, height: 900 });
        for (const [screen, route] of storeScreens) {
          await page.goto(BASE + storePath(locale, route), { waitUntil: "domcontentloaded", timeout: 60000 });
          await waitReady(page);
          await shot(page, screen, locale, width);
        }
        console.log(`store ${locale} ${width} done`);
      }
      await context.close();
    }
  }

  const adminScreenDefs = [
    ["admin-dashboard", "/admin"],
    ["admin-orders", "/admin/orders"],
    ["admin-order-detail", "__ORDER__"],
    ["admin-products", "/admin/products"],
    ["admin-product-form", "__PRODUCT__"],
    ["admin-brands", "/admin/brands"],
    ["admin-categories", "/admin/categories"],
    ["admin-shipping", "/admin/shipping"],
    ["admin-messages", "/admin/messages"],
    ["admin-settings", "/admin/settings"],
    ["admin-users", "/admin/users"],
    ["admin-activity", "/admin/activity"],
    ["admin-profile", "/admin/profile"],
  ].filter(([name]) => wantScreen(name));

  if (adminScreenDefs.length > 0 || wantScreen("admin-login")) {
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
      if (wantScreen("admin-login")) {
        for (const width of WIDTHS) {
          await page.setViewportSize({ width, height: 900 });
          await waitReady(page);
          await shot(page, "admin-login", locale, width);
        }
      }
      if (adminScreenDefs.length > 0) {
        await page.setViewportSize({ width: 1440, height: 900 });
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
        await page.request
          .patch(BASE + "/api/admin/profile", {
            data: { action: "locale", locale },
            headers: { "Content-Type": "application/json" },
          })
          .catch(() => {});
        await page.reload({ waitUntil: "domcontentloaded" });
        await waitReady(page);

        const orderHref = await page.evaluate(() => {
          const link = [...document.querySelectorAll('a[href^="/admin/orders/"]')]
            .map((a) => a.getAttribute("href"))
            .find((h) => h && /\/admin\/orders\/[^/?]+/.test(h));
          return link || "/admin/orders";
        });
        const productHref = await page.evaluate(() => {
          const link = [...document.querySelectorAll('a[href*="/admin/products/"]')]
            .map((a) => a.getAttribute("href"))
            .find((h) => h && h.includes("/edit"));
          return link || "/admin/products/new";
        });

        for (const width of WIDTHS) {
          await page.setViewportSize({ width, height: 900 });
          for (const [screen, rawRoute] of adminScreenDefs) {
            const route = rawRoute === "__ORDER__" ? orderHref : rawRoute === "__PRODUCT__" ? productHref : rawRoute;
            await page.goto(BASE + route, { waitUntil: "domcontentloaded", timeout: 60000 });
            await waitReady(page);
            await shot(page, screen, locale, width);
          }
          console.log(`admin ${locale} ${width} done`);
        }

        if (originalAdminLocale && locale === "ar") {
          await page.request
            .patch(BASE + "/api/admin/profile", {
              data: { action: "locale", locale: originalAdminLocale },
              headers: { "Content-Type": "application/json" },
            })
            .catch(() => {});
        }
      }
      await context.close();
    }
  }

  await browser.close();
  console.log(`Captured ${STAGE} screenshots to ${outDir}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
