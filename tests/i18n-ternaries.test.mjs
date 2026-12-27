import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { findInlineLocaleTernaries, findHardcodedAttributes } from "../scripts/i18n-report.mjs";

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
});
