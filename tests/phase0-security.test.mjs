import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { escapeCsvField } from "../lib/csv.ts";
import { serializeJsonLd } from "../lib/jsonld.ts";

const ROOT = process.cwd();

test("CSV export: neutralizes formula injection prefixes (=, +, -, @, tab, CR)", () => {
  assert.equal(escapeCsvField("=SUM(A1:A2)"), "'=SUM(A1:A2)");
  assert.equal(escapeCsvField("+1234567890"), "'+1234567890");
  assert.equal(escapeCsvField("-100"), "'-100");
  assert.equal(escapeCsvField("@cmd"), "'@cmd");
  assert.equal(escapeCsvField("\t=cmd"), "'\t=cmd");
  assert.equal(escapeCsvField("\r=cmd"), '"\'\r=cmd"');
  // Normal values and commas
  assert.equal(escapeCsvField("Cairo"), "Cairo");
  assert.equal(escapeCsvField("12, Zamalek"), '"12, Zamalek"');
  assert.equal(escapeCsvField(null), "");
});

test("JSON-LD: escapes < as \\u003c when product name contains </script>", () => {
  const payload = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: "Rose </script><script>alert(1)</script> Perfume",
  };
  const serialized = serializeJsonLd(payload);
  assert.equal(serialized.includes("</script>"), false);
  assert.equal(serialized.includes("<"), false);
  assert.equal(
    serialized.includes("\\u003c/script>\\u003cscript>alert(1)\\u003c/script>"),
    true
  );
  // Still valid JSON when parsed back
  const parsed = JSON.parse(serialized);
  assert.equal(parsed.name, payload.name);
});

test("JSON-LD: both store layout and product page use serializeJsonLd", () => {
  const layoutSrc = fs.readFileSync(path.join(ROOT, "app/(store)/[locale]/layout.tsx"), "utf8");
  const productSrc = fs.readFileSync(
    path.join(ROOT, "app/(store)/[locale]/products/[slug]/page.tsx"),
    "utf8"
  );
  assert.equal(layoutSrc.includes("serializeJsonLd("), true);
  assert.equal(productSrc.includes("serializeJsonLd("), true);
});

test("Sitemap: /cart is excluded from app/sitemap.ts", () => {
  const sitemapSrc = fs.readFileSync(path.join(ROOT, "app/sitemap.ts"), "utf8");
  assert.equal(sitemapSrc.includes('"/cart"'), false);
});

test("Prisma client: no silent connection_limit=15 fallback and globalThis retained in prod", () => {
  const prismaSrc = fs.readFileSync(path.join(ROOT, "lib/prisma.ts"), "utf8");
  assert.equal(prismaSrc.includes('connection_limit", "15"'), false);
  assert.equal(prismaSrc.includes("globalForPrisma.prisma = prisma;"), true);
  assert.equal(prismaSrc.includes("if (isDev) globalForPrisma.prisma = prisma"), false);
});
