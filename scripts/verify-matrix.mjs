import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { createRequire } from "node:module";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const require = createRequire(import.meta.url);
const prisma = new PrismaClient();
const root = process.cwd();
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

function loadAxeSource() {
  const candidates = [
    path.join(root, "node_modules/axe-core/axe.min.js"),
    path.join(process.env.LOCALAPPDATA || "", "npm-cache/_npx/0f94ee7615faf582/node_modules/axe-core/axe.min.js"),
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) return fs.readFileSync(c, "utf8");
  }
  throw new Error("axe.min.js not found");
}

const WIDTHS = [360, 390, 768, 1024, 1440];
const LOCALES = ["en", "ar"];

function storePath(locale, route) {
  if (locale === "ar") return route === "/" ? "/" : route;
  return route === "/" ? "/en" : `/en${route}`;
}

async function loginAdmin(page, email, password) {
  await page.goto(`${BASE}/login`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.fill('input[type="email"], input[name="email"]', email);
  await page.fill('input[type="password"], input[name="password"]', password);
  await Promise.all([
    page.waitForURL((u) => !u.pathname.includes("/login"), { timeout: 20000 }),
    page.click('button[type="submit"]'),
  ]);
  await page.waitForLoadState("domcontentloaded");
  await page.waitForTimeout(250);
}

async function auditPage(page, axeSource, { label, expectedLocale, expectedDir }) {
  const consoleErrors = [];
  const pageErrors = [];
  const onConsole = (msg) => {
    if (msg.type() === "error") {
      const txt = msg.text();
      if (!txt.includes("csp-report") && !txt.includes("ERR_ABORTED")) {
        consoleErrors.push(txt);
      }
    }
  };
  const onPageError = (err) => pageErrors.push(String(err));
  page.on("console", onConsole);
  page.on("pageerror", onPageError);

  try {
    await page.waitForLoadState("domcontentloaded");
    await page.waitForTimeout(350);

    const layout = await page.evaluate(() => {
      const html = document.documentElement;
      return {
        lang: html.getAttribute("lang"),
        dir: html.getAttribute("dir"),
        scrollWidth: html.scrollWidth,
        innerWidth: window.innerWidth,
        overflow: html.scrollWidth - window.innerWidth,
      };
    });

    await page.evaluate(axeSource);
    const axeRes = await page.evaluate(async () => {
      // @ts-ignore
      return await window.axe.run(document, {
        runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa"] },
      });
    });

    const seriousOrCritical = (axeRes.violations || []).filter(
      (v) => v.impact === "serious" || v.impact === "critical"
    );

    return {
      label,
      langOk: layout.lang === expectedLocale,
      dirOk: layout.dir === expectedDir,
      lang: layout.lang,
      dir: layout.dir,
      overflow: layout.overflow,
      overflowOk: layout.overflow <= 1,
      consoleErrors,
      pageErrors,
      axeViolations: seriousOrCritical.map((v) => ({
        id: v.id,
        impact: v.impact,
        nodes: v.nodes.length,
        targets: v.nodes.slice(0, 3).map((n) => n.target.join(" ")),
      })),
    };
  } finally {
    page.off("console", onConsole);
    page.off("pageerror", onPageError);
  }
}

async function main() {
  const { chromium } = loadPlaywright();
  const axeSource = loadAxeSource();

  const [sampleProduct, sampleBrand, sampleOrder] = await Promise.all([
    prisma.product.findFirst({ where: { isActive: true }, select: { slug: true, id: true, name: true, nameAr: true, price: true, imageUrl: true, variants: { take: 1 } } }),
    prisma.brand.findFirst({ select: { slug: true } }),
    prisma.order.findFirst({ select: { id: true } }),
  ]);

  const storefrontRoutes = [
    "/",
    "/products",
    sampleProduct ? `/products/${sampleProduct.slug}` : "/products",
    "/brands",
    sampleBrand ? `/brands/${sampleBrand.slug}` : "/brands",
    "/bundles",
    "/about",
    "/cart",
    "/checkout",
    "/wishlist",
    "/order-status",
  ];

  const ownerAdminRoutes = [
    "/admin",
    "/admin/orders",
    sampleOrder ? `/admin/orders/${sampleOrder.id}` : "/admin/orders",
    "/admin/products",
    "/admin/products/new",
    "/admin/brands",
    "/admin/categories",
    "/admin/shipping",
    "/admin/messages",
    "/admin/activity",
    "/admin/profile",
    "/admin/settings",
    "/admin/users",
  ];

  const staffAdminRoutes = [
    "/admin",
    "/admin/orders",
    "/admin/products",
    "/admin/brands",
    "/admin/categories",
    "/admin/messages",
    "/admin/profile",
  ];

  // Create temporary STAFF admin user for matrix testing
  const staffEmail = `matrix-staff-${Date.now()}@example.com`;
  const staffPassword = `Staff!${crypto.randomBytes(6).toString("hex")}`;
  const passwordHash = await bcrypt.hash(staffPassword, 10);
  const staffUser = await prisma.adminUser.create({
    data: {
      email: staffEmail,
      password: passwordHash,
      role: "STAFF",
      isActive: true,
    },
  });

  const browser = await chromium.launch({
    executablePath: fs.existsSync(CHROME) ? CHROME : undefined,
    headless: true,
  });

  const failures = [];
  let totalChecks = 0;

  try {
    // 1. Storefront matrix
    for (const locale of LOCALES) {
      const expectedDir = locale === "ar" ? "rtl" : "ltr";
      for (const width of WIDTHS) {
        const ctx = await browser.newContext({ viewport: { width, height: 900 } });
        await ctx.route("**/api/csp-report", (r) => r.fulfill({ status: 204, body: "" }));
        if (sampleProduct) {
          await ctx.addInitScript((p) => {
            localStorage.setItem(
              "potion-cart",
              JSON.stringify({
                state: {
                  items: [
                    {
                      productId: p.id,
                      variantId: p.variants?.[0]?.id || "v1",
                      size: "100ml",
                      name: p.name,
                      nameAr: p.nameAr || p.name,
                      price: p.variants?.[0]?.price || p.price,
                      imageUrl: p.imageUrl,
                      quantity: 1,
                    },
                  ],
                },
                version: 0,
              })
            );
          }, sampleProduct);
        }
        const page = await ctx.newPage();
        await page.emulateMedia({ reducedMotion: "reduce" });
        for (const route of storefrontRoutes) {
          const url = `${BASE}${storePath(locale, route)}`;
          await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60000 });
          const res = await auditPage(page, axeSource, {
            label: `store ${locale} ${width} ${route}`,
            expectedLocale: locale,
            expectedDir,
          });
          totalChecks++;
          if (!res.langOk || !res.dirOk || !res.overflowOk || res.consoleErrors.length || res.pageErrors.length || res.axeViolations.length) {
            failures.push(res);
          }
        }
        await ctx.close();
      }
      console.log(`Storefront matrix ${locale} done (${WIDTHS.length * storefrontRoutes.length} checks)`);
    }

    // 2. Admin matrix helper
    const runAdminRole = async (roleName, email, password, routes) => {
      for (const locale of LOCALES) {
        const expectedDir = locale === "ar" ? "rtl" : "ltr";
        for (const width of WIDTHS) {
          const ctx = await browser.newContext({ viewport: { width, height: 900 } });
          await ctx.route("**/api/csp-report", (r) => r.fulfill({ status: 204, body: "" }));
          await ctx.addCookies([
            {
              name: "ADMIN_LOCALE",
              value: locale,
              domain: "localhost",
              path: "/",
            },
          ]);
          const page = await ctx.newPage();
          await page.emulateMedia({ reducedMotion: "reduce" });
          await prisma.adminUser.update({ where: { email }, data: { locale } });
          await loginAdmin(page, email, password);
          for (const route of routes) {
            await page.goto(`${BASE}${route}`, { waitUntil: "domcontentloaded", timeout: 60000 });
            const res = await auditPage(page, axeSource, {
              label: `admin-${roleName} ${locale} ${width} ${route}`,
              expectedLocale: locale,
              expectedDir,
            });
            totalChecks++;
            if (!res.langOk || !res.dirOk || !res.overflowOk || res.consoleErrors.length || res.pageErrors.length || res.axeViolations.length) {
              failures.push(res);
            }
          }
          await ctx.close();
        }
        console.log(`Admin ${roleName} matrix ${locale} done (${WIDTHS.length * routes.length} checks)`);
      }
    };

    const ownerEmail = process.env.ADMIN_EMAIL;
    const ownerPassword = process.env.ADMIN_PASSWORD;
    if (!ownerEmail || !ownerPassword) {
      throw new Error("ADMIN_EMAIL / ADMIN_PASSWORD missing in .env");
    }
    const ownerOrig = await prisma.adminUser.findUnique({ where: { email: ownerEmail }, select: { locale: true } });

    try {
      await runAdminRole("OWNER", ownerEmail, ownerPassword, ownerAdminRoutes);
      await runAdminRole("STAFF", staffEmail, staffPassword, staffAdminRoutes);
    } finally {
      if (ownerOrig) {
        await prisma.adminUser.update({ where: { email: ownerEmail }, data: { locale: ownerOrig.locale } });
      }
    }
  } finally {
    await browser.close();
    await prisma.adminUser.delete({ where: { id: staffUser.id } });
    console.log(`Deleted temporary STAFF user id: ${staffUser.id}`);
    await prisma.$disconnect();
  }

  console.log(`\nMatrix complete: ${totalChecks} total page checks, ${failures.length} failures.`);
  if (failures.length > 0) {
    console.log(JSON.stringify(failures, null, 2));
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
