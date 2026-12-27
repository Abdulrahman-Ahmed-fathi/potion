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
  if (specifier.startsWith("@/")) target = path.join(ROOT, specifier.slice(2));
  else if (specifier.startsWith(".") && context.parentURL) {
    const parentPath = decodeURIComponent(new URL(context.parentURL).pathname).replace(/^\\/([A-Za-z]:)/, "$1");
    target = path.resolve(path.dirname(parentPath), specifier);
  } else return nextResolve(specifier, context);
  for (const candidate of [target, target + ".ts", target + ".tsx"]) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return nextResolve(pathToFileURL(candidate).href, context);
  }
  return nextResolve(specifier, context);
}
`;
register(`data:text/javascript;base64,${Buffer.from(loaderCode).toString("base64")}`, import.meta.url);

const { languageAlternates, openGraphLocale } = await import("../lib/store-locale.ts");

function source(relativePath) {
  return fs.readFileSync(path.join(ROOT, relativePath), "utf8");
}

test("SEO alternates pair Arabic, English, and x-default URLs while preserving English slugs", () => {
  const urls = languageAlternates("/products/oud-rose");
  assert.equal(urls["ar-EG"], "http://localhost:3000/products/oud-rose");
  assert.equal(urls.en, "http://localhost:3000/en/products/oud-rose");
  assert.equal(urls["x-default"], urls["ar-EG"]);
  assert.equal(openGraphLocale("ar"), "ar_EG");
  assert.equal(openGraphLocale("en"), "en_US");
});

test("store routes set language direction and localized product structured data", () => {
  const routing = source("i18n/routing.ts");
  const layout = source("app/(store)/[locale]/layout.tsx");
  const product = source("app/(store)/[locale]/products/[slug]/page.tsx");
  assert.match(routing, /locale === "ar" \? "rtl" : "ltr"/);
  assert.match(layout, /dir=\{getDirection\(locale\)\}/);
  assert.match(product, /inLanguage: params\.locale === "ar" \? "ar-EG" : "en"/);
  assert.match(product, /languageAlternates\(`\/products\/\$\{product\.slug\}`\)/);
  assert.match(product, /productTypeAr/);
  assert.match(product, /product\.descriptionAr\?\.trim\(\) \|\|/);
});

test("RTL carousels use logical edge detection, direction-aware scrolling, and snap points", () => {
  const files = [
    "components/store/ShopByTypeSection.tsx",
    "components/store/BestSellersSection.tsx",
    "components/store/FeaturedBundlesSection.tsx",
  ].map(source).join("\n");
  assert.match(files, /getComputedStyle\(carousel\)\.direction === "rtl"/);
  assert.match(files, /scrollBy\(/);
  assert.match(files, /snap-x snap-mandatory/);
  assert.match(files, /snap-start/);
});

test("checkout keeps phone and email LTR while localizing governorates and order locale", () => {
  const checkout = source("app/(store)/[locale]/checkout/CheckoutClient.tsx");
  assert.match(checkout, /locale: locale === "ar" \? "ar" : "en"/);
  assert.match(checkout, /dir="ltr"/);
  assert.match(checkout, /getGovernorateLabel\(gov, locale\)/);
  assert.match(checkout, /useTranslations\("store\.copy"\)/);
  assert.match(checkout, /useTranslations\("store\.validationErrors"\)/);
});

test("homepage hero fallbacks remain Arabic when Arabic settings are empty", () => {
  const hero = source("components/store/HeroSection.tsx");
  const trust = source("components/store/TrustStripSection.tsx");
  const home = source("app/(store)/[locale]/page.tsx");
  const ar = JSON.parse(source("messages/ar.json"));
  assert.match(ar.store.hero.defaultTitle, /عطور فاخرة وعناية وباقات مختارة/);
  assert.match(hero, /t\("defaultTitle"\)/);
  assert.match(hero, /defaultSubtitle/);
  assert.match(ar.store.hero.badge, /فن الجمال والعطور/);
  assert.match(hero, /t\("badge"\)/);
  assert.match(trust, /getTranslations\("store\.trust"\)/);
  assert.match(ar.store.trust.codTitle, /الدفع عند الاستلام/);
  assert.match(home, /settings\.brandStoryTextAr/);
});

test("client product UI imports shared helpers without bundling Prisma", () => {
  const productCard = source("components/store/ProductCard.tsx");
  const quickShop = source("components/store/QuickShopModal.tsx");
  const detail = source("app/(store)/[locale]/products/[slug]/ProductDetailClient.tsx");
  for (const file of [productCard, quickShop, detail]) {
    assert.match(file, /@\/lib\/product-display/);
  }
  assert.doesNotMatch(productCard, /import \{[^}]*getDefaultVariant[^}]*\} from "@\/lib\/products"/s);
});

test("RTL mobile navigation drawer enters from its logical edge", () => {
  const navbar = source("components/store/Navbar.tsx");
  assert.match(navbar, /initial=\{\{ x: locale === "ar" \? "-100%" : "100%" \}\}/);
  assert.match(navbar, /exit=\{\{ x: locale === "ar" \? "-100%" : "100%" \}\}/);
});
