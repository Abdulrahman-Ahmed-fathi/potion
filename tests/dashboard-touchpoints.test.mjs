import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");

function readFile(rel) {
  return readFileSync(path.join(root, rel), "utf8");
}

// Test 1: AdminSidebar uses burgundy background and BrandLogo
{
  const src = readFile("components/admin/AdminSidebar.tsx");
  assert.ok(src.includes("bg-burgundy"), "AdminSidebar must use bg-burgundy");
  assert.ok(src.includes("BrandLogo"), "AdminSidebar must render BrandLogo");
  assert.ok(src.includes("variant=\"sidebar\""), "BrandLogo must use sidebar variant");
  assert.ok(!src.includes("bg-brown"), "AdminSidebar must not use legacy bg-brown");
  console.log("✓ AdminSidebar: bg-burgundy and BrandLogo verified");
}

// Test 2: AdminTopbar uses new design tokens
{
  const src = readFile("components/admin/AdminTopbar.tsx");
  assert.ok(src.includes("border-line"), "AdminTopbar must use border-line");
  assert.ok(src.includes("text-ink"), "AdminTopbar must use text-ink");
  assert.ok(src.includes("bg-primary"), "AdminTopbar must use bg-primary for badge pulse");
  assert.ok(!src.includes("text-brown"), "AdminTopbar must not use legacy text-brown");
  console.log("✓ AdminTopbar: new design tokens verified");
}

// Test 3: Admin Login page uses BrandLogo and primary tokens
{
  const src = readFile("app/(admin)/login/page.tsx");
  assert.ok(src.includes("BrandLogo"), "Login page must use BrandLogo");
  assert.ok(src.includes("bg-primary"), "Login page submit button must use bg-primary");
  assert.ok(!src.includes("from-brown"), "Login page must not use legacy brown gradient");
  console.log("✓ Login page: BrandLogo and primary tokens verified");
}

// Test 4: Email templates use new palette tokens and Poppins font
{
  const src = readFile("lib/email.ts");
  assert.ok(src.includes("#A82D49"), "email.ts must contain primary color #A82D49");
  assert.ok(src.includes("#5E1627"), "email.ts must contain burgundy #5E1627");
  assert.ok(src.includes("Poppins"), "email.ts must use Poppins font stack");
  assert.ok(!src.includes("#3D1C10"), "email.ts must not contain legacy #3D1C10");
  console.log("✓ Email templates: new palette and typography verified");
}

// Test 5: Dynamic favicon helper in site-settings and layout
{
  const siteSettings = readFile("lib/site-settings.ts");
  assert.ok(siteSettings.includes("getStoreFavicon"), "lib/site-settings.ts must export getStoreFavicon");
  const layout = readFile("app/layout.tsx");
  assert.ok(layout.includes("getStoreFavicon"), "app/layout.tsx must call getStoreFavicon");
  console.log("✓ Favicon: dynamic favicon helper verified");
}

// Test 6: ToastProvider uses new tokens
{
  const src = readFile("components/providers/ToastProvider.tsx");
  assert.ok(src.includes("#A82D49"), "ToastProvider must use primary color #A82D49");
  assert.ok(src.includes("#E5C6CE"), "ToastProvider must use line border #E5C6CE");
  assert.ok(!src.includes("#3D1C10"), "ToastProvider must not use legacy brown #3D1C10");
  console.log("✓ ToastProvider: new tokens verified");
}

// Test 7: Button, Badge, Input use new tokens
{
  const btn = readFile("components/ui/button.tsx");
  assert.ok(btn.includes("bg-primary"), "button.tsx default must use bg-primary");
  assert.ok(!btn.includes("bg-brown"), "button.tsx must not use bg-brown");

  const badge = readFile("components/ui/badge.tsx");
  assert.ok(badge.includes("bg-primary"), "badge.tsx default must use bg-primary");

  const input = readFile("components/ui/input.tsx");
  assert.ok(input.includes("border-line"), "input.tsx must use border-line");
  console.log("✓ UI primitives: button, badge, input verified");
}

console.log("\nAll dashboard-touchpoints tests passed ✓");
