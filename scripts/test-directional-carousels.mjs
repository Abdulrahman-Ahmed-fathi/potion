import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);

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

const BASE = process.env.RTL_AUDIT_BASE || "http://localhost:3000";
const CHROME = process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe";

async function testCarouselAt(page, sectionName, prevBtns, nextBtns, index, locale) {
  const isAr = locale === "ar";
  const prevBtn = prevBtns.nth(index);
  const nextBtn = nextBtns.nth(index);

  if ((await prevBtn.count()) === 0 || (await nextBtn.count()) === 0) {
    return { section: sectionName, locale, status: "not-present" };
  }

  await prevBtn.scrollIntoViewIfNeeded();
  await page.waitForTimeout(200);

  const prevDisabledAtStart = await prevBtn.isDisabled();
  assert.equal(prevDisabledAtStart, true, `${sectionName} (${locale}): Previous should be disabled at start`);

  if (await nextBtn.isDisabled()) {
    return { section: sectionName, locale, status: "fit-no-overflow" };
  }

  const prevBox = await prevBtn.boundingBox();
  const nextBox = await nextBtn.boundingBox();
  assert.ok(prevBox && nextBox, `${sectionName} (${locale}): bounding boxes must exist`);
  if (isAr) {
    assert.ok(
      prevBox.x > nextBox.x,
      `${sectionName} (ar): Previous (${prevBox.x}) should be right of Next (${nextBox.x})`
    );
  } else {
    assert.ok(
      prevBox.x < nextBox.x,
      `${sectionName} (en): Previous (${prevBox.x}) should be left of Next (${nextBox.x})`
    );
  }

  const container = prevBtn.locator("xpath=ancestor::div[contains(@class,'relative')][1]");
  const scrollBefore = await container.evaluate((el) => {
    const scroller = el.querySelector(".overflow-x-auto");
    return scroller ? scroller.scrollLeft : null;
  });

  await nextBtn.click();
  await page.waitForTimeout(600);

  const scrollAfter = await container.evaluate((el) => {
    const scroller = el.querySelector(".overflow-x-auto");
    return scroller ? scroller.scrollLeft : null;
  });

  if (scrollBefore !== null && scrollAfter !== null) {
    if (isAr) {
      assert.ok(
        scrollAfter < scrollBefore,
        `${sectionName} (ar): Next should scroll left (${scrollBefore} -> ${scrollAfter})`
      );
    } else {
      assert.ok(
        scrollAfter > scrollBefore,
        `${sectionName} (en): Next should scroll right (${scrollBefore} -> ${scrollAfter})`
      );
    }
  }

  const prevDisabledAfter = await prevBtn.isDisabled();
  assert.equal(prevDisabledAfter, false, `${sectionName} (${locale}): Previous should be enabled after Next`);

  await prevBtn.click();
  await page.waitForTimeout(500);

  console.log(`[PASS] ${sectionName} (${locale})`);
  return { section: sectionName, locale, status: "passed" };
}

async function main() {
  const { chromium } = loadPlaywright();
  const browser = await chromium.launch({
    headless: true,
    executablePath: fs.existsSync(CHROME) ? CHROME : undefined,
  });

  const results = [];
  for (const locale of ["en", "ar"]) {
    const isAr = locale === "ar";
    const context = await browser.newContext({ viewport: { width: 1024, height: 900 } });
    await context.route("**/api/csp-report", (r) => r.fulfill({ status: 204, body: "" }));
    const page = await context.newPage();
    await page.goto(`${BASE}${isAr ? "/" : "/en"}`, { waitUntil: "domcontentloaded", timeout: 60000 });
    await page.waitForTimeout(1000);

    const catPrev = page.getByRole("button", { name: isAr ? "الفئات السابقة" : "Previous categories" });
    const catNext = page.getByRole("button", { name: isAr ? "الفئات التالية" : "Next categories" });
    const catCount = await catPrev.count();
    for (let i = 0; i < catCount; i++) {
      results.push(await testCarouselAt(page, `CategoryOrType-${i}`, catPrev, catNext, i, locale));
    }

    const prodPrev = page.getByRole("button", { name: isAr ? "المنتجات السابقة" : "Previous products" });
    const prodNext = page.getByRole("button", { name: isAr ? "المنتجات التالية" : "Next products" });
    const prodCount = await prodPrev.count();
    for (let i = 0; i < prodCount; i++) {
      results.push(await testCarouselAt(page, `ProductsCarousel-${i}`, prodPrev, prodNext, i, locale));
    }

    const bunPrev = page.getByRole("button", { name: isAr ? "الباقات السابقة" : "Previous bundles" });
    const bunNext = page.getByRole("button", { name: isAr ? "الباقات التالية" : "Next bundles" });
    if ((await bunPrev.count()) > 0) {
      results.push(await testCarouselAt(page, "FeaturedBundlesSection", bunPrev, bunNext, 0, locale));
    }

    await context.close();
  }

  await browser.close();
  console.log("Carousel test summary:", JSON.stringify(results));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
