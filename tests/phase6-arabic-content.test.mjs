import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { register } from "node:module";

const ROOT = process.cwd();
const loaderCode = `
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const ROOT = ${JSON.stringify(ROOT)};

export async function resolve(specifier, context, nextResolve) {
  let target = specifier;
  if (specifier.startsWith("@/")) {
    target = path.join(ROOT, specifier.slice(2));
  } else if (specifier.startsWith(".") && context.parentURL) {
    const parentPath = decodeURIComponent(new URL(context.parentURL).pathname).replace(/^\\/([A-Za-z]:)/, "$1");
    target = path.resolve(path.dirname(parentPath), specifier);
  } else {
    return nextResolve(specifier, context);
  }

  for (const cand of [target, target + ".ts", target + ".tsx", path.join(target, "index.ts")]) {
    if (fs.existsSync(cand) && fs.statSync(cand).isFile()) {
      return nextResolve(pathToFileURL(cand).href, context);
    }
  }
  return nextResolve(specifier, context);
}
`;
register(`data:text/javascript;base64,${Buffer.from(loaderCode).toString("base64")}`, import.meta.url);

const {
  localized,
  GOVERNORATE_NAMES_AR,
  getGovernorateLabel,
  getMissingTranslationLanguage,
} = await import("../lib/i18n-content.ts");
const { EGYPTIAN_GOVERNORATES, createOrderSchema } = await import("../lib/validations.ts");

test("localized() returns Arabic for ar, English for en, and falls back in both directions", () => {
  const full = { name: "Velvet Rose", nameAr: "ورد مخملي" };
  assert.equal(localized(full, "name", "ar"), "ورد مخملي");
  assert.equal(localized(full, "name", "en"), "Velvet Rose");

  const enOnly = { name: "Velvet Rose", nameAr: "   " };
  assert.equal(localized(enOnly, "name", "ar"), "Velvet Rose");
  assert.equal(localized(enOnly, "name", "en"), "Velvet Rose");

  const arOnly = { name: "", nameAr: "ورد مخملي" };
  assert.equal(localized(arOnly, "name", "en"), "ورد مخملي");
  assert.equal(localized(arOnly, "name", "ar"), "ورد مخملي");

  assert.equal(localized(null, "name", "ar"), "");
  assert.equal(localized({}, "name", "en"), "");
});

test("all 27 Egyptian governorates have Arabic display names in code", () => {
  assert.equal(EGYPTIAN_GOVERNORATES.length, 27);
  for (const gov of EGYPTIAN_GOVERNORATES) {
    assert.ok(
      typeof GOVERNORATE_NAMES_AR[gov] === "string" && GOVERNORATE_NAMES_AR[gov].length > 0,
      `Missing Arabic governorate name for ${gov}`
    );
    assert.equal(getGovernorateLabel(gov, "en"), gov);
    assert.equal(getGovernorateLabel(gov, "ar"), GOVERNORATE_NAMES_AR[gov]);
  }
});

test("getMissingTranslationLanguage detects missing AR or EN", () => {
  assert.equal(
    getMissingTranslationLanguage({
      name: "Oud",
      description: "Rich oud perfume",
      nameAr: null,
      descriptionAr: null,
    }),
    "ar"
  );
  assert.equal(
    getMissingTranslationLanguage({
      name: "",
      description: "Rich oud perfume",
      nameAr: "عود",
      descriptionAr: "عطر عود فاخر",
    }),
    "en"
  );
  assert.equal(
    getMissingTranslationLanguage({
      name: "Oud",
      description: "Rich oud perfume",
      nameAr: "عود",
      descriptionAr: "عطر عود فاخر",
    }),
    null
  );
});

test("createOrderSchema validates locale and orders route snapshots locale + nameAr", () => {
  const baseOrder = {
    firstName: "Nour",
    lastName: "Ahmed",
    email: "nour@example.com",
    phone: "01012345678",
    address: "10 Nile Street",
    city: "Maadi",
    governorate: "Cairo",
    items: [{ productId: "p1", variantId: "v1", quantity: 1 }],
  };
  assert.equal(createOrderSchema.safeParse({ ...baseOrder, locale: "ar" }).success, true);
  assert.equal(createOrderSchema.safeParse({ ...baseOrder, locale: "en" }).success, true);
  assert.equal(createOrderSchema.safeParse({ ...baseOrder, locale: "fr" }).success, false);

  const ordersRoute = fs.readFileSync(path.join(ROOT, "app/api/orders/route.ts"), "utf8");
  assert.ok(ordersRoute.includes('locale: data.locale === "ar" ? "ar" : "en"'));
  assert.ok(ordersRoute.includes("nameAr: product.nameAr ?? null"));
});
