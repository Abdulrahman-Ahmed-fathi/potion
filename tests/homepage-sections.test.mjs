import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");

function readFile(rel) {
  return readFileSync(path.join(root, rel), "utf8");
}

// Test 1: HeroSection does not contain "Special Offer"
{
  const src = readFile("components/store/HeroSection.tsx");
  assert.ok(!src.includes("Special Offer"), "HeroSection must not contain 'Special Offer' text");
  console.log("✓ HeroSection: Special Offer removed");
}

// Test 2: HeroSection does not contain floating pill
{
  const src = readFile("components/store/HeroSection.tsx");
  assert.ok(!src.includes("bottom-5 left-5 right-5"), "Floating pill must be removed from HeroSection");
  console.log("✓ HeroSection: floating pill removed");
}

// Test 3: Homepage page.tsx passes correct limits
{
  const src = readFile("app/(store)/[locale]/page.tsx");
  assert.ok(src.includes("getFeaturedProducts(10)"), "getFeaturedProducts should be called with limit 10");
  assert.ok(src.includes("getBestSellerProducts(10)"), "getBestSellerProducts should be called with limit 10");
  assert.ok(src.includes("getPotionProducts(10)"), "getPotionProducts should be called with limit 10");
  assert.ok(src.includes("getPartnerBrands(5)"), "getPartnerBrands should be called with limit 5");
  console.log("✓ Homepage: section fetch limits correct");
}

// Test 4: SwipeRow component exists and has correct role
{
  const src = readFile("components/store/SwipeRow.tsx");
  assert.ok(src.includes('role="region"'), "SwipeRow must have role=region");
  assert.ok(src.includes("aria-roledescription"), "SwipeRow must have aria-roledescription");
  assert.ok(src.includes("aria-label"), "SwipeRow must have aria-label");
  console.log("✓ SwipeRow: accessibility attributes present");
}

// Test 5: No hardcoded "Special Offer" in any homepage section
{
  const files = [
    "components/store/HeroSection.tsx",
    "components/store/PartnerBrandsSection.tsx",
    "components/store/FeaturedBundlesSection.tsx",
    "components/store/PotionLineSection.tsx",
    "components/store/BestSellersSection.tsx",
  ];
  for (const f of files) {
    const src = readFile(f);
    assert.ok(!src.includes("Special Offer"), `${f} must not contain 'Special Offer'`);
  }
  console.log("✓ No 'Special Offer' in any section component");
}

// Test 6: New tokens used (not old legacy tokens)
{
  const heroSrc = readFile("components/store/HeroSection.tsx");
  assert.ok(!heroSrc.includes("bg-cream\""), "HeroSection: bg-cream should be replaced");
  assert.ok(!heroSrc.includes("text-gold\""), "HeroSection: text-gold should be replaced");
  assert.ok(heroSrc.includes("bg-primary") || heroSrc.includes("bg-blush"), "HeroSection: new tokens used");
  console.log("✓ HeroSection: legacy tokens replaced");
}

console.log("\nAll homepage-sections tests passed ✓");
