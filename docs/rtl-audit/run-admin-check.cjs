const fs = require("node:fs");
const path = require("node:path");
const { createRequire } = require("node:module");
require("dotenv").config({ path: path.join(process.cwd(), ".env"), quiet: true });
const requireFromHere = createRequire(__filename);
const { chromium } = requireFromHere(path.join(
  process.env.LOCALAPPDATA || "",
  "npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright"
));

const base = "http://localhost:3000";
const widths = [360, 390, 768, 1024, 1440];
const adminScreens = [
  ["dashboard", "/admin"],
  ["orders", "/admin/orders"],
  ["products", "/admin/products"],
  ["bundles", "/admin/products?type=BUNDLE"],
  ["brands", "/admin/brands"],
  ["categories", "/admin/categories"],
  ["shipping", "/admin/shipping"],
  ["messages", "/admin/messages"],
  ["settings", "/admin/settings"],
  ["users", "/admin/users"],
  ["activity", "/admin/activity"],
  ["profile", "/admin/profile"],
];

async function main() {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) throw new Error("Owner test credentials unavailable");

  const browser = await chromium.launch({
    headless: true,
    executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  });
  const results = [];
  let originalLocale = null;

  for (const locale of ["en", "ar"]) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await context.route("**/api/csp-report", (route) => route.fulfill({ status: 204, body: "" }));
    const page = await context.newPage();
    const consoleErrors = [];
    page.on("pageerror", (error) => consoleErrors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") consoleErrors.push(message.text());
    });

    await page.goto(`${base}/login`, { waitUntil: "domcontentloaded", timeout: 60000 });
    await page.evaluate((value) => {
      document.cookie = `ADMIN_LOCALE=${value}; Path=/; Max-Age=31536000; SameSite=Lax`;
    }, locale);
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForTimeout(500);
    await page.locator("#email").fill(email);
    await page.locator("#password").fill(password);
    await page.locator('button[type="submit"]').click();
    await page.waitForURL("**/admin**", { timeout: 30000 });

    if (originalLocale === null) {
      const profileResponse = await page.request.get(`${base}/api/admin/profile`);
      if (profileResponse.ok()) {
        const profile = await profileResponse.json();
        originalLocale = profile.locale === "en" ? "en" : "ar";
      }
    }
    await page.request.patch(`${base}/api/admin/profile`, {
      data: { action: "locale", locale },
      headers: { "Content-Type": "application/json" },
    });
    const orderHref = await page.evaluate(() =>
      [...document.querySelectorAll('a[href^="/admin/orders/"]')]
        .map((link) => link.getAttribute("href"))
        .find((href) => href && /\/admin\/orders\/[^/?]+/.test(href)) || "/admin/orders"
    );
    const productHref = await page.evaluate(() =>
      [...document.querySelectorAll('a[href*="/admin/products/"]')]
        .map((link) => link.getAttribute("href"))
        .find((href) => href && href.includes("/edit")) || "/admin/products/new"
    );
    const screens = [
      ["login", "/login"],
      ["order-detail", orderHref],
      ["product-form", productHref],
      ...adminScreens,
    ];

    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 });
      for (const [screen, route] of screens) {
        consoleErrors.length = 0;
        try {
          await page.goto(`${base}${route}`, { waitUntil: "domcontentloaded", timeout: 60000 });
          await page.waitForTimeout(250);
          await page.addScriptTag({ path: path.join(process.cwd(), "node_modules/axe-core/axe.min.js") });
          const audit = await page.evaluate(async () => {
            const html = document.documentElement;
            const axeResult = await axe.run(document, {
              runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
            });
            const outside = [...document.querySelectorAll("body *")].filter((element) => {
              if (!(element instanceof HTMLElement) || element.getAttribute("aria-hidden") === "true") return false;
              const style = getComputedStyle(element);
              if (style.display === "none" || style.visibility === "hidden") return false;
              const rect = element.getBoundingClientRect();
              return rect.width > 0 && rect.height > 0 && (rect.left < -2 || rect.right > innerWidth + 2);
            }).length;
            return {
              lang: html.lang,
              dir: html.dir,
              overflow: html.scrollWidth > innerWidth + 2 || document.body.scrollWidth > innerWidth + 2,
              scrollWidth: Math.max(html.scrollWidth, document.body.scrollWidth),
              viewportWidth: innerWidth,
              outsideCount: outside,
              axeViolations: axeResult.violations.map(({ id, impact, nodes }) => ({ id, impact, count: nodes.length })),
            };
          });
          results.push({ role: "owner", locale, width, screen, ...audit, consoleErrors: [...consoleErrors] });
        } catch (error) {
          results.push({ role: "owner", locale, width, screen, error: error.message, consoleErrors: [...consoleErrors] });
        }
      }
    }

    if (originalLocale) {
      await page.request.patch(`${base}/api/admin/profile`, {
        data: { action: "locale", locale: originalLocale },
        headers: { "Content-Type": "application/json" },
      }).catch(() => {});
    }
    await context.close();
  }

  await browser.close();
  const output = path.join(process.cwd(), "docs/rtl-audit/admin-browser-check.json");
  fs.writeFileSync(output, JSON.stringify(results, null, 2));
  const failures = results.filter((row) => row.error || row.overflow || row.outsideCount > 0 || row.consoleErrors?.length || row.axeViolations?.length || row.lang !== row.locale || row.dir !== (row.locale === "ar" ? "rtl" : "ltr"));
  console.log(JSON.stringify({ runs: results.length, failures: failures.length, failureSummary: failures.map(({ locale, width, screen, error, overflow, outsideCount, consoleErrors, axeViolations, lang, dir }) => ({ locale, width, screen, error: error ? "navigation error" : undefined, overflow, outsideCount, consoleErrorCount: consoleErrors?.length, axeViolations, lang, dir })) }));
}

main().catch((error) => {
  console.error("Admin browser check failed; details omitted to avoid logging environment or request data.");
  process.exitCode = 1;
});
