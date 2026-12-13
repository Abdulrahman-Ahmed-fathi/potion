require("dotenv").config({ quiet: true });
const path = require("node:path");
const { createRequire } = require("node:module");
const localRequire = createRequire(__filename);
const { chromium } = localRequire(path.join(
  process.env.LOCALAPPDATA || "",
  "npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright"
));

async function main() {
  const browser = await chromium.launch({ headless: true, executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe" });
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });
  await page.goto("http://localhost:3000/login", { waitUntil: "domcontentloaded" });
  await page.evaluate(() => {
    document.cookie = "ADMIN_LOCALE=en; Path=/; Max-Age=31536000; SameSite=Lax";
  });
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForTimeout(500);
  await page.locator("#email").fill(process.env.ADMIN_EMAIL);
  await page.locator("#password").fill(process.env.ADMIN_PASSWORD);
  await page.locator('button[type="submit"]').click();
  await page.waitForURL("**/admin**", { timeout: 30000 });
  await page.goto("http://localhost:3000/admin/products", { waitUntil: "domcontentloaded" });
  const href = await page.locator('a[href*="/edit"]').first().getAttribute("href");
  const response = await page.goto(`http://localhost:3000${href}`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(500);
  console.log(JSON.stringify({ status: response?.status(), productFormRendered: await page.getByText("Product Details", { exact: false }).count() > 0, errorCount: errors.length }));
  await browser.close();
}

main().catch(() => { console.error("Product form check failed; request details omitted."); process.exitCode = 1; });
