const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require(path.join(
  process.env.LOCALAPPDATA || "",
  "npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright"
));
const sharp = require("sharp");

const out = process.cwd() + "/docs/rtl-audit";
const widths = [360, 390, 768, 1024, 1440];

async function main() {
  const browser = await chromium.launch({
    headless: true,
    executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  });
  const rows = [];
  for (const locale of ["en", "ar"]) {
    for (const width of widths) {
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      const prefix = locale === "en" ? "/en" : "";
      await page.goto(`http://localhost:3000${prefix}/products/9pm-eau-de-parfum`, {
        waitUntil: "domcontentloaded",
        timeout: 60000,
      });
      await page.waitForTimeout(500);
      const metrics = await page.evaluate(() => ({
        lang: document.documentElement.lang,
        dir: document.documentElement.dir,
        scrollWidth: document.documentElement.scrollWidth,
        viewportWidth: innerWidth,
      }));
      rows.push({ locale, width, ...metrics });
      fs.writeFileSync(
        path.join(out, `raw-product-${locale}-${width}.png`),
        await page.screenshot({ fullPage: true, animations: "disabled" })
      );
      await page.close();
    }
  }

  for (const width of widths) {
    const en = sharp(path.join(out, `raw-product-en-${width}.png`));
    const ar = sharp(path.join(out, `raw-product-ar-${width}.png`));
    const [enMeta, arMeta] = await Promise.all([en.metadata(), ar.metadata()]);
    const height = Math.max(enMeta.height, arMeta.height);
    const background = { r: 250, g: 248, b: 245 };
    await sharp({
      create: {
        width: enMeta.width + arMeta.width + 16,
        height,
        channels: 3,
        background: { r: 30, g: 20, b: 22 },
      },
    })
      .composite([
        {
          input: await en.extend({ bottom: height - enMeta.height, background }).png().toBuffer(),
          left: 0,
          top: 0,
        },
        {
          input: await ar.extend({ bottom: height - arMeta.height, background }).png().toBuffer(),
          left: enMeta.width + 16,
          top: 0,
        },
      ])
      .png()
      .toFile(path.join(out, `product-${width}.png`));
  }

  fs.writeFileSync(path.join(out, "product-regression.json"), JSON.stringify(rows, null, 2));
  console.log(JSON.stringify({
    runs: rows.length,
    overflow: rows.filter((row) => row.scrollWidth > row.viewportWidth),
    directionMismatch: rows.filter((row) => row.lang !== row.locale || row.dir !== (row.locale === "ar" ? "rtl" : "ltr")),
  }));
  await browser.close();
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
