import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  findInlineLocaleTernaries,
  findHardcodedAttributes,
  findBilingualDictionaries,
  scanBilingualDictionariesInSource,
} from "../scripts/i18n-report.mjs";

const ROOT = process.cwd();

test("no inline locale text ternaries remain in app/ or components/", () => {
  const hits = findInlineLocaleTernaries(ROOT);
  assert.equal(
    hits.length,
    0,
    `Found ${hits.length} inline locale text ternaries:\n` +
      hits.map((h) => `  ${h.file}:${h.line}: ${h.text}`).join("\n")
  );
});

test("no hard-coded English user-visible attributes remain in app/ or components/", () => {
  const hits = findHardcodedAttributes(ROOT);
  assert.equal(
    hits.length,
    0,
    `Found ${hits.length} hard-coded English attributes:\n` +
      hits.map((h) => `  ${h.file}:${h.line} [${h.attr}]: ${h.text}`).join("\n")
  );
});

test("owner glossary terms are enforced in ar.json", () => {
  const ar = JSON.parse(fs.readFileSync(path.join(ROOT, "messages/ar.json"), "utf8"));
  assert.equal(ar.common.brandName, "POTION");
  assert.equal(ar.store.nav.brands, "العلامات التجارية");
  assert.equal(ar.store.cart.title, "السلة");
  assert.equal(ar.store.nav.bundles, "الباقات");
  assert.equal(ar.store.checkout.title, "إتمام الطلب");
  assert.equal(ar.store.checkout.placeOrder, "إرسال الطلب");
  assert.equal(ar.admin.profile.role, "الدور");
  assert.equal(ar.admin.users.owner, "المالك");
  assert.equal(ar.admin.users.staff, "موظف");
  assert.notEqual(ar.store.checkout.placeOrder, "تأكيد الطلب");
  assert.equal(ar.store.copy.placeOrder, "إرسال الطلب");
  assert.equal(ar.store.copy.placeOrderShort, "إرسال الطلب");
  for (const ns of ["checkout", "copy", "validationErrors", "apiErrors"]) {
    for (const [k, v] of Object.entries(ar.store[ns] ?? {})) {
      assert.ok(
        !String(v).includes("تأكيد الطلب"),
        `ar.store.${ns}.${k} must not use "تأكيد الطلب" for order submission/retry: ${v}`
      );
    }
  }
});

test("no bilingual EN/AR dictionaries exist outside messages/ and scanner catches deliberate sample", () => {
  const hits = findBilingualDictionaries(ROOT);
  assert.equal(
    hits.length,
    0,
    `Found ${hits.length} bilingual dictionaries outside messages/:\n` +
      hits.map((h) => `  ${h.file}:${h.line}: ${h.text}`).join("\n")
  );

  const sample = `
    const COPY = {
      cart: ["Cart", "السلة"],
      checkout: { en: "Checkout", ar: "إتمام الطلب" },
    };
  `;
  const sampleHits = scanBilingualDictionariesInSource(sample, "deliberate-sample.ts");
  assert.equal(sampleHits.length, 2, "Scanner must fail/detect both tuple and {en, ar} dictionary entries");
});
