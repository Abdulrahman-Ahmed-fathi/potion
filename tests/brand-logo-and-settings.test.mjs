import test from "node:test";
import assert from "node:assert/strict";
import { settingsSchema } from "../lib/validations.ts";

function sRGBtoLin(colorChannel) {
  const c = colorChannel / 255;
  return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function luminance(hex) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return 0.2126 * sRGBtoLin(r) + 0.7152 * sRGBtoLin(g) + 0.0722 * sRGBtoLin(b);
}

function contrast(hex1, hex2) {
  const l1 = luminance(hex1);
  const l2 = luminance(hex2);
  const brighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (brighter + 0.05) / (darker + 0.05);
}

test("settingsSchema accepts valid logo parameters and rejects negative dimensions", () => {
  const valid = {
    storeName: "POTION",
    tagline: "Egyptian artisanal atelier",
    phone: "01000000000",
    email: "care@potion.eg",
    address: "Cairo, Egypt",
    instagram: "",
    facebook: "",
    whatsapp: "201000000000",
    aboutText: "",
    heroTitle: "Welcome to POTION",
    heroSubtitle: "Handcrafted Luxury",
    heroImageUrl: "https://res.cloudinary.com/demo/hero.jpg",
    logoUrl: "/potion-logo.png",
    logoLightUrl: "/potion-logo-light.png",
    logoWidth: 1024,
    logoHeight: 372,
    faviconUrl: "/favicon.ico",
  };

  const parsed = settingsSchema.safeParse(valid);
  assert.equal(parsed.success, true);

  const invalid = {
    ...valid,
    logoWidth: -100, // Negative dimension
  };
  const parsedInvalid = settingsSchema.safeParse(invalid);
  assert.equal(parsedInvalid.success, false);
});

test("Color contrast ratios for all critical text and background pairs meet WCAG AA (>= 4.5:1)", () => {
  const tokens = {
    primary: "#A82D49",
    primaryHover: "#872138",
    blush: "#F8E5EA",
    canvas: "#FAF8F5",
    surface: "#FFFFFF",
    ink: "#2D2326",
    muted: "#7A686D",
    burgundy: "#5E1627",
    white: "#FFFFFF",
  };

  // Text on button / dark
  const whiteOnPrimary = contrast(tokens.white, tokens.primary);
  assert.ok(whiteOnPrimary >= 4.5, `White on primary (${whiteOnPrimary.toFixed(2)}) must be >= 4.5:1`);

  const whiteOnBurgundy = contrast(tokens.white, tokens.burgundy);
  assert.ok(whiteOnBurgundy >= 4.5, `White on burgundy (${whiteOnBurgundy.toFixed(2)}) must be >= 4.5:1`);

  // Body text on backgrounds
  const inkOnCanvas = contrast(tokens.ink, tokens.canvas);
  assert.ok(inkOnCanvas >= 4.5, `Ink on canvas (${inkOnCanvas.toFixed(2)}) must be >= 4.5:1`);

  const inkOnSurface = contrast(tokens.ink, tokens.surface);
  assert.ok(inkOnSurface >= 4.5, `Ink on surface (${inkOnSurface.toFixed(2)}) must be >= 4.5:1`);

  const inkOnBlush = contrast(tokens.ink, tokens.blush);
  assert.ok(inkOnBlush >= 4.5, `Ink on blush (${inkOnBlush.toFixed(2)}) must be >= 4.5:1`);

  // Muted secondary text
  const mutedOnCanvas = contrast(tokens.muted, tokens.canvas);
  assert.ok(mutedOnCanvas >= 4.5, `Muted on canvas (${mutedOnCanvas.toFixed(2)}) must be >= 4.5:1`);

  const mutedOnSurface = contrast(tokens.muted, tokens.surface);
  assert.ok(mutedOnSurface >= 4.5, `Muted on surface (${mutedOnSurface.toFixed(2)}) must be >= 4.5:1`);
});
