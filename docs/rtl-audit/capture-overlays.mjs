import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { chromium } = require(
  path.join(process.env.LOCALAPPDATA || "", "npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright")
);
const sharp = require("sharp");
const outDir = path.join(process.cwd(), "docs/rtl-audit");
const BASE = "http://localhost:3000";
const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";

async function stitch(enBuf, arBuf, dest, width) {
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

async function main() {
  const browser = await chromium.launch({
    headless: true,
    executablePath: fs.existsSync(CHROME) ? CHROME : undefined,
  });
  const widths = [360, 390, 768];
  const shots = {};
  for (const locale of ["en", "ar"]) {
    const context = await browser.newContext({ viewport: { width: 390, height: 900 } });
    const page = await context.newPage();
    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 });
      const url = locale === "ar" ? BASE + "/" : BASE + "/en";
      await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60000 });
      await page.waitForTimeout(600);
      const name = locale === "ar" ? "فتح قائمة التنقل" : "Open navigation menu";
      await page.getByRole("button", { name }).click();
      await page.waitForTimeout(400);
      const buf = await page.screenshot({ animations: "disabled" });
      fs.writeFileSync(path.join(outDir, `raw-mobile-nav-${locale}-${width}.png`), buf);
      shots[`${locale}-${width}`] = buf;
    }
    await context.close();
  }
  for (const width of widths) {
    await stitch(shots[`en-${width}`], shots[`ar-${width}`], path.join(outDir, `mobile-nav-${width}.png`), width);
  }

  require("dotenv").config({ path: path.join(process.cwd(), ".env") });
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  const loginShots = {};
  for (const locale of ["en", "ar"]) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    await page.goto(BASE + "/login", { waitUntil: "domcontentloaded" });
    await page.evaluate((next) => {
      document.cookie = `ADMIN_LOCALE=${next}; Path=/; Max-Age=31536000; SameSite=Lax`;
    }, locale);
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForTimeout(400);
    for (const width of [360, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      const buf = await page.screenshot({ fullPage: true, animations: "disabled" });
      fs.writeFileSync(path.join(outDir, `raw-admin-login-${locale}-${width}.png`), buf);
      loginShots[`${locale}-${width}`] = buf;
    }
    await context.close();
  }
  for (const width of [360, 390, 768, 1024, 1440]) {
    await stitch(loginShots[`en-${width}`], loginShots[`ar-${width}`], path.join(outDir, `admin-login-${width}.png`), width);
  }
  await browser.close();
  console.log("overlays done");
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
