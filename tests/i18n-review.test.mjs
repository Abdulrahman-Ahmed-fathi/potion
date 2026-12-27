import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { extractInlinePairs, flatten } from "../scripts/generate-i18n-review.mjs";

const ROOT = process.cwd();

test("i18n review pairs English keys with their own Arabic values", () => {
  const en = JSON.parse(fs.readFileSync(path.join(ROOT, "messages/en.json"), "utf8"));
  const ar = JSON.parse(fs.readFileSync(path.join(ROOT, "messages/ar.json"), "utf8"));
  assert.equal(ar.store.breadcrumbs.home, "الرئيسية");
  assert.equal(ar.store.breadcrumbs.products, "المنتجات");
  assert.equal(ar.store.breadcrumbs.bundles, "الباقات");
  assert.equal(ar.store.breadcrumbs.brands, "العلامات التجارية");
  assert.equal(ar.store.breadcrumbs.about, "عن POTION");
  assert.equal(ar.store.breadcrumbs.ariaLabel, "مسار التنقل");

  assert.equal(en.store.filters.types.PERFUME, "Perfumes");
  assert.equal(ar.store.filters.types.PERFUME, "العطور");

  assert.equal(en.store.orderTimeline.placed, "Placed");
  assert.equal(ar.store.orderTimeline.placed, "تم تسجيل الطلب");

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
