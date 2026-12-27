import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();

const PUBLIC_API_FILES = [
  "app/api/orders/route.ts",
  "app/api/orders/lookup/route.ts",
  "app/api/orders/receipt/route.ts",
  "app/api/cart/validate/route.ts",
  "app/api/products/route.ts",
  "app/api/products/[slug]/route.ts",
  "app/api/products/featured/route.ts",
  "app/api/search/route.ts",
  "app/api/contact/route.ts",
  "lib/email/sender.ts",
];

test("every public API route and lib/email returns UPPER_SNAKE_CASE error codes with EN and AR messages", () => {
  const en = JSON.parse(fs.readFileSync(path.join(ROOT, "messages/en.json"), "utf8"));
  const ar = JSON.parse(fs.readFileSync(path.join(ROOT, "messages/ar.json"), "utf8"));
  const enErrors = en.store?.apiErrors ?? {};
  const arErrors = ar.store?.apiErrors ?? {};

  const errorPropRe = /\berror\s*:\s*(["'`])([^"'`\n]+)\1/g;
  const codePropRe = /\bcode\s*:\s*(["'`])([^"'`\n]+)\1/g;
  const foundCodes = new Set();

  for (const rel of PUBLIC_API_FILES) {
    const content = fs.readFileSync(path.join(ROOT, rel), "utf8");
    for (const re of [errorPropRe, codePropRe]) {
      re.lastIndex = 0;
      let m;
      while ((m = re.exec(content)) !== null) {
        const val = m[2];
        // Ignore Prisma error codes like P2002
        if (/^P\d{4}$/.test(val)) continue;
        assert.match(
          val,
          /^[A-Z][A-Z0-9_]+$/,
          `Expected UPPER_SNAKE_CASE error code in ${rel}, found "${val}"`
        );
        foundCodes.add(val);
      }
    }
  }

  assert.ok(foundCodes.size >= 15, `Expected >= 15 public error codes, found ${foundCodes.size}`);

  for (const code of foundCodes) {
    assert.ok(
      typeof enErrors[code] === "string" && enErrors[code].trim().length > 0,
      `Missing EN store.apiErrors.${code}`
    );
    assert.ok(
      typeof arErrors[code] === "string" && arErrors[code].trim().length > 0,
      `Missing AR store.apiErrors.${code}`
    );
  }
});

test("public Zod schemas use validation keys translated in EN and AR", () => {
  const en = JSON.parse(fs.readFileSync(path.join(ROOT, "messages/en.json"), "utf8"));
  const ar = JSON.parse(fs.readFileSync(path.join(ROOT, "messages/ar.json"), "utf8"));
  const enVal = en.store?.validationErrors ?? {};
  const arVal = ar.store?.validationErrors ?? {};

  const expectedKeys = [
    "firstNameRequired",
    "lastNameRequired",
    "invalidEmail",
    "phoneDigits",
    "addressRequired",
    "cityRequired",
    "governorateRequired",
    "nameRequired",
    "messageMin",
  ];

  const validationsSrc = fs.readFileSync(path.join(ROOT, "lib/validations.ts"), "utf8");
  for (const key of expectedKeys) {
    assert.ok(validationsSrc.includes(`"${key}"`), `lib/validations.ts must use key "${key}"`);
    assert.ok(enVal[key] && enVal[key].trim().length > 0, `Missing EN store.validationErrors.${key}`);
    assert.ok(arVal[key] && arVal[key].trim().length > 0, `Missing AR store.validationErrors.${key}`);
  }
});
