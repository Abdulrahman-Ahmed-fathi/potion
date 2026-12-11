import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");

function readFile(rel) {
  return readFileSync(path.join(root, rel), "utf8");
}

// Test 1: Color token definitions in globals.css
{
  const css = readFile("app/globals.css");
  assert.ok(css.includes("--primary-color: #A82D49;"), "Primary token must be #A82D49");
  assert.ok(css.includes("--primary-hover: #872138;"), "Primary hover must be #872138");
  assert.ok(css.includes("--secondary-bg: #F8E5EA;"), "Secondary bg must be #F8E5EA");
  assert.ok(css.includes("--site-background: #FAF8F5;"), "Site bg must be #FAF8F5");
  assert.ok(css.includes("--card-background: #FFFFFF;"), "Card bg must be #FFFFFF");
  assert.ok(css.includes("--text-main: #2D2326;"), "Text main must be #2D2326");
  assert.ok(css.includes("--text-muted: #7A686D;"), "Text muted must be #7A686D");
  assert.ok(css.includes("--border-color: #E5C6CE;"), "Border color must be #E5C6CE");
  assert.ok(css.includes("--footer-bg: #5E1627;"), "Footer bg must be #5E1627");
  console.log("✓ globals.css: all 9 POTION tokens correctly defined");
}

// Test 2: Poppins font stack and viewport theme-color
{
  const layout = readFile("app/layout.tsx");
  const fonts = readFile("lib/fonts.ts");
  const css = readFile("app/globals.css");
  assert.ok(layout.includes('@fontsource/poppins/400.css'), "Poppins must be bundled locally");
  assert.ok(layout.includes('@fontsource/cairo/400.css'), "Cairo must be bundled locally");
  assert.ok(css.includes('--font-poppins: "Poppins"'), "Poppins family variable must be defined");
  assert.ok(css.includes('--font-cairo: "Cairo"'), "Cairo family variable must be defined");
  assert.ok(layout.includes('themeColor: "#A82D49"'), "Theme color must be #A82D49");
  assert.ok(!fonts.includes("Cormorant_Garamond"), "Cormorant Garamond must not be loaded");
  assert.ok(!fonts.includes("Jost"), "Jost must not be loaded");
  console.log("✓ RootLayout: Poppins typography and theme-color verified");
}

// Test 3: Brand name read from lib/brand.ts
{
  const brand = readFile("lib/brand.ts");
  assert.ok(brand.includes('BRAND_NAME = "POTION"'), "BRAND_NAME must be POTION");
  console.log("✓ Brand: POTION canonical name verified");
}

// Test 4: Contrast ratios verified
{
  function getLuminance(r, g, b) {
    const a = [r, g, b].map((v) => {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return a[0] * 0.2126 + a[1] * 0.7152 + a[2] * 0.0722;
  }
  function hexToRgb(hex) {
    const num = parseInt(hex.replace("#", ""), 16);
    return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
  }
  function contrastRatio(hex1, hex2) {
    const lum1 = getLuminance(...hexToRgb(hex1));
    const lum2 = getLuminance(...hexToRgb(hex2));
    const brightest = Math.max(lum1, lum2);
    const darkest = Math.min(lum1, lum2);
    return (brightest + 0.05) / (darkest + 0.05);
  }

  // White on primary: #FFFFFF on #A82D49 >= 4.5:1
  const whiteOnPrimary = contrastRatio("#FFFFFF", "#A82D49");
  assert.ok(whiteOnPrimary >= 4.5, `White on primary must meet AA (${whiteOnPrimary.toFixed(2)})`);

  // White on burgundy: #FFFFFF on #5E1627 >= 7.0:1 (AAA)
  const whiteOnBurgundy = contrastRatio("#FFFFFF", "#5E1627");
  assert.ok(whiteOnBurgundy >= 7.0, `White on burgundy must meet AAA (${whiteOnBurgundy.toFixed(2)})`);

  // Ink on canvas: #2D2326 on #FAF8F5 >= 7.0:1 (AAA)
  const inkOnCanvas = contrastRatio("#2D2326", "#FAF8F5");
  assert.ok(inkOnCanvas >= 7.0, `Ink on canvas must meet AAA (${inkOnCanvas.toFixed(2)})`);

  // Primary on canvas: #A82D49 on #FAF8F5 >= 4.5:1 (AA)
  const primaryOnCanvas = contrastRatio("#A82D49", "#FAF8F5");
  assert.ok(primaryOnCanvas >= 4.5, `Primary on canvas must meet AA (${primaryOnCanvas.toFixed(2)})`);

  console.log("✓ WCAG AA / AAA contrast ratios: All passed");
}

console.log("\nAll brand-qa-cleanup tests passed ✓");
