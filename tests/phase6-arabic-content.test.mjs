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
  if (specifier === "server-only") return { shortCircuit: true, url: "data:text/javascript,export%20{}" };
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
  localizeGender,
  localizeConcentration,
} = await import("../lib/i18n-content.ts");
const { EGYPTIAN_GOVERNORATES, createOrderSchema } = await import("../lib/validations.ts");
const { normalizeOrderLocale } = await import("../lib/order-locale.ts");
const { useCartStore } = await import("../lib/cart.ts");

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

test("an Arabic-page order keeps locale ar in persisted order data", () => {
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
  const arabicOrder = createOrderSchema.parse({ ...baseOrder, locale: "ar" });
  assert.equal(arabicOrder.locale, "ar");
  const persistedOrderData = { locale: normalizeOrderLocale(arabicOrder.locale) };
  assert.equal(persistedOrderData.locale, "ar");
  assert.equal(createOrderSchema.safeParse({ ...baseOrder, locale: "en" }).success, true);
  assert.equal(createOrderSchema.safeParse({ ...baseOrder, locale: "fr" }).success, false);

  const ordersRoute = fs.readFileSync(path.join(ROOT, "app/api/orders/route.ts"), "utf8");
  assert.ok(ordersRoute.includes("locale: normalizeOrderLocale(data.locale)"));
  assert.ok(ordersRoute.includes("nameAr: product.nameAr ?? null"));
});

test("cart store preserves both name and nameAr so switching language updates display", () => {
  useCartStore.getState().clearCart();
  useCartStore.getState().addItem({
    productId: "p-bi",
    variantId: "v-bi",
    size: "50ml",
    name: "Amber Oud",
    nameAr: "عود العنبر",
    price: 500,
    imageUrl: "https://example.com/a.jpg",
    slug: "amber-oud",
    stock: 5,
  });
  const stored = useCartStore.getState().items[0];
  assert.equal(localized(stored, "name", "en"), "Amber Oud");
  assert.equal(localized(stored, "name", "ar"), "عود العنبر");
  useCartStore.getState().clearCart();
});

test("checkout sends active locale and wishlist/recently-viewed/quick-shop localize", () => {
  const checkoutSrc = fs.readFileSync(
    path.join(ROOT, "app/(store)/[locale]/checkout/CheckoutClient.tsx"),
    "utf8"
  );
  assert.ok(checkoutSrc.includes('locale: locale === "ar" ? "ar" : "en"'));

  const recentSrc = fs.readFileSync(
    path.join(ROOT, "components/store/RecentlyViewed.tsx"),
    "utf8"
  );
  assert.ok(recentSrc.includes("nameAr?: string | null"));

  const wishlistSrc = fs.readFileSync(
    path.join(ROOT, "app/(store)/[locale]/wishlist/WishlistClient.tsx"),
    "utf8"
  );
  assert.ok(wishlistSrc.includes("/api/products?ids="));
  assert.ok(wishlistSrc.includes("<ProductGrid products={products} />"));

  const productCardSrc = fs.readFileSync(
    path.join(ROOT, "components/store/ProductCard.tsx"),
    "utf8"
  );
  assert.ok(productCardSrc.includes('localized(product, "name", locale)'));

  const quickShopSrc = fs.readFileSync(
    path.join(ROOT, "components/store/QuickShopModal.tsx"),
    "utf8"
  );
  assert.ok(quickShopSrc.includes('localized(product, "name", locale)'));
  assert.ok(quickShopSrc.includes('localized(product.category, "name", locale)'));
});

test("catalog saves refresh both localized storefront trees and public product data is bilingual", () => {
  const revalidateSrc = fs.readFileSync(path.join(ROOT, "lib/revalidate.ts"), "utf8");
  assert.ok(revalidateSrc.includes('revalidatePath("/ar", "layout")'));
  assert.ok(revalidateSrc.includes('revalidatePath("/en", "layout")'));

  const productsSrc = fs.readFileSync(path.join(ROOT, "lib/products.ts"), "utf8");
  assert.ok(productsSrc.includes('category: { select: { id: true, name: true, nameAr: true, slug: true } }'));
  assert.ok(productsSrc.includes('brand: { select: { id: true, name: true, nameAr: true, slug: true'));
});

test("unpublished policies and missing or unpublished product slugs take the 404 path", () => {
  const policyPage = fs.readFileSync(path.join(ROOT, "app/(store)/[locale]/policies/[slug]/page.tsx"), "utf8");
  const productPage = fs.readFileSync(path.join(ROOT, "app/(store)/[locale]/products/[slug]/page.tsx"), "utf8");
  const productApi = fs.readFileSync(path.join(ROOT, "app/api/products/[slug]/route.ts"), "utf8");
  assert.ok(policyPage.includes("if (!policy || !policy.isPublished) notFound()"));
  assert.ok(productPage.includes("if (!product || !product.isActive) notFound()"));
  assert.ok(productApi.includes("status: 404"));
});

test("storefront field coverage is maintained and FAQ text switches language", () => {
  const coverage = fs.readFileSync(path.join(ROOT, "docs/phase6-storefront-field-coverage.md"), "utf8");
  for (const field of ["nameAr", "descriptionAr", "imageAltAr", "fragranceFamilyAr", "topNotesAr", "skinTypeAr", "howToUseAr"]) {
    assert.ok(coverage.includes(field), `Coverage missing ${field}`);
  }
  const faqSrc = fs.readFileSync(path.join(ROOT, "components/store/FaqSection.tsx"), "utf8");
  assert.ok(faqSrc.includes("faq.questionAr"));
  assert.ok(faqSrc.includes("faq.answerAr"));
});

test("localizeGender and localizeConcentration return Arabic labels for ar", () => {
  assert.equal(localizeGender("Unisex", "ar"), "للجنسين");
  assert.equal(localizeGender("Men", "ar"), "رجالي");
  assert.equal(localizeGender("Women", "ar"), "نسائي");
  assert.equal(localizeGender("Unisex", "en"), "Unisex");

  assert.equal(localizeConcentration("Eau de Parfum", "ar"), "أو دو بارفان");
  assert.equal(localizeConcentration("Eau de Toilette", "ar"), "أو دو تواليت");
  assert.equal(localizeConcentration("Eau de Parfum", "en"), "Eau de Parfum");
});
