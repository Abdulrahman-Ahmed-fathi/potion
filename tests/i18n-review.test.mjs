import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { extractInlinePairs, flatten } from "../scripts/generate-i18n-review.mjs";

const ROOT = process.cwd();

test("i18n review pairs English keys with their own Arabic values", () => {
  const breadcrumbs = fs.readFileSync(path.join(ROOT, "components/store/Breadcrumbs.tsx"), "utf8");
  const rows = extractInlinePairs(breadcrumbs, "components/store/Breadcrumbs.tsx");
  const byKey = Object.fromEntries(rows.map(([key, en, ar]) => [en, ar]));
  assert.equal(byKey.Home, "الرئيسية");
  assert.equal(byKey.Products, "المنتجات");
  assert.equal(byKey.Bundles, "الباقات");
  assert.equal(byKey.Brands, "العلامات التجارية");
  assert.equal(byKey.About, "عن POTION");
  assert.equal(byKey.Breadcrumbs, "مسار التنقل");

  const filter = fs.readFileSync(path.join(ROOT, "components/store/FilterSidebar.tsx"), "utf8");
  const filterRows = extractInlinePairs(filter, "components/store/FilterSidebar.tsx");
  assert.ok(filterRows.some(([, en, ar]) => en === "Perfumes" && ar === "العطور"));

  const shopByType = fs.readFileSync(path.join(ROOT, "components/store/ShopByTypeSection.tsx"), "utf8");
  const typeRows = extractInlinePairs(shopByType, "components/store/ShopByTypeSection.tsx");
  assert.ok(typeRows.some(([, en, ar]) => en === "Value Bundles" && ar === "باقات مميزة"));
  assert.ok(typeRows.some(([, en, ar]) => en === "Curated sets with built-in savings" && ar === "مجموعات مختارة مع توفير مضمون"));

  const orderTimeline = fs.readFileSync(path.join(ROOT, "components/store/OrderTimeline.tsx"), "utf8");
  const timelineRows = extractInlinePairs(orderTimeline, "components/store/OrderTimeline.tsx");
  assert.ok(timelineRows.some(([, en, ar]) => en === "Placed" && ar === "تم الاستلام"));

  const governorates = fs.readFileSync(path.join(ROOT, "lib/i18n-content.ts"), "utf8");
  const governorateRows = extractInlinePairs(governorates, "lib/i18n-content.ts");
  assert.ok(governorateRows.some(([, en, ar]) => en === "Port Said" && ar === "بورسعيد"));
  assert.ok(governorateRows.some(([, en, ar]) => en === "Beni Suef" && ar === "بني سويف"));
  const review = fs.readFileSync(path.join(ROOT, "docs/i18n-review.md"), "utf8");
  const reviewedGovernorates = review.split(/\r?\n/).filter((line) => line.startsWith("| lib/i18n-content.ts:map."));
  assert.equal(reviewedGovernorates.length, governorateRows.length, "every governorate must be represented once");
  for (const [key, english, arabic] of governorateRows) {
    assert.ok(reviewedGovernorates.includes(`| ${key} | ${english} | ${arabic} |`), `Governorate pair mismatch for ${english}`);
  }
});

test("message catalogs stay aligned by key", () => {
  const en = JSON.parse(fs.readFileSync(path.join(ROOT, "messages/en.json"), "utf8"));
  const ar = JSON.parse(fs.readFileSync(path.join(ROOT, "messages/ar.json"), "utf8"));
  const enKeys = flatten(en).map(([key]) => key);
  const arKeys = flatten(ar).map(([key]) => key);
  assert.deepEqual(enKeys, arKeys);
  assert.equal(ar.store.nav.brands, "العلامات التجارية");
  assert.equal(ar.admin.profile.role, "الدور");
  assert.equal(ar.admin.users.owner, "المالك");
  assert.equal(ar.admin.users.staff, "موظف");
  assert.equal(ar.admin.activity.actor, "الحساب");
});

test("generated review uses the English source from the same catalog key", () => {
  const en = JSON.parse(fs.readFileSync(path.join(ROOT, "messages/en.json"), "utf8"));
  const expectedSources = new Map(flatten(en));
  const review = fs.readFileSync(path.join(ROOT, "docs/i18n-review.md"), "utf8");
  const reviewSources = new Map();

  for (const line of review.split(/\r?\n/)) {
    const row = /^\| ((?:\\\||[^|])*) \| ((?:\\\||[^|])*) \|/.exec(line);
    if (!row) continue;
    const key = row[1].trim();
    if (!expectedSources.has(key)) continue;
    reviewSources.set(key, row[2].trim().replaceAll("\\|", "|"));
  }

  assert.equal(reviewSources.size, expectedSources.size, "every keyed catalog string must appear once in the review");
  for (const [key, expected] of expectedSources) {
    assert.equal(reviewSources.get(key), expected, `English source mismatch for ${key}`);
  }
});
