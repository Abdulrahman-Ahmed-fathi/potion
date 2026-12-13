import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { register } from "node:module";

// Register lightweight @/* alias & extensionless .ts/.tsx resolver for Node 22 strip-types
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
    const parentPath = new URL(context.parentURL).pathname.replace(/^\\/([A-Za-z]:)/, "$1");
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
  isBundleWithinWindow,
  getBundleOutOfStockComponents,
} = await import("../lib/bundle.ts");
const { filterLowStockProducts } = await import("../lib/products-helpers.ts");
const {
  buildProductsCsv,
  previewProductsCsvImport,
  PRODUCT_CSV_MAX_ROWS,
} = await import("../lib/products-csv.ts");
const { productFormSchema } = await import("../lib/validations.ts");

test("stock events: every stock-mutating route records StockEvent inside the same transaction", () => {
  const orderRoute = fs.readFileSync(path.join(ROOT, "app/api/orders/route.ts"), "utf8");
  assert.ok(orderRoute.includes("recordStockEvent(tx,"), "Order creation must record StockEvent inside tx");
  assert.ok(orderRoute.includes('"ORDER_RESERVE"'));

  const statusRoute = fs.readFileSync(path.join(ROOT, "app/api/admin/orders/[id]/status/route.ts"), "utf8");
  assert.ok(statusRoute.includes("recordStockEvent(tx,"), "Order status must record StockEvent inside tx");
  assert.ok(statusRoute.includes('"ORDER_CANCEL"'));
  assert.ok(statusRoute.includes('"ORDER_REOPEN"'));

  const productPatchRoute = fs.readFileSync(path.join(ROOT, "app/api/admin/products/[id]/route.ts"), "utf8");
  assert.ok(productPatchRoute.includes("recordStockEvent(tx,"), "Product PATCH must record StockEvent inside tx");
  assert.ok(productPatchRoute.includes('"MANUAL_EDIT"'));

  const quickEditRoute = fs.readFileSync(path.join(ROOT, "app/api/admin/products/[id]/quick-edit/route.ts"), "utf8");
  assert.ok(quickEditRoute.includes("recordStockEvent(tx,"), "Quick-edit PATCH must record StockEvent inside tx");

  const importRoute = fs.readFileSync(path.join(ROOT, "app/api/admin/products/import/route.ts"), "utf8");
  assert.ok(importRoute.includes("recordStockEvent(tx,"), "CSV import must record StockEvent inside tx");
  assert.ok(importRoute.includes('"CSV_IMPORT"'));
});

test("bundle schedule window: enforces startsAt and endsAt in pure helper, storefront, cart, and order API", () => {
  const now = new Date("2026-12-07T12:00:00Z");
  assert.equal(isBundleWithinWindow({ startsAt: null, endsAt: null }, now), true);
  assert.equal(
    isBundleWithinWindow({ startsAt: "2026-12-08T00:00:00Z", endsAt: null }, now),
    false,
    "Future startsAt must be rejected"
  );
  assert.equal(
    isBundleWithinWindow({ startsAt: null, endsAt: "2026-12-06T00:00:00Z" }, now),
    false,
    "Past endsAt must be rejected"
  );
  assert.equal(
    isBundleWithinWindow(
      { startsAt: "2026-12-01T00:00:00Z", endsAt: "2026-12-10T00:00:00Z" },
      now
    ),
    true
  );

  const productsLib = fs.readFileSync(path.join(ROOT, "lib/products.ts"), "utf8");
  assert.ok(productsLib.includes("activeBundleWindowWhere()"));

  const searchApi = fs.readFileSync(path.join(ROOT, "app/api/search/route.ts"), "utf8");
  assert.ok(searchApi.includes("activeBundleWindowWhere()"));

  const sitemapSrc = fs.readFileSync(path.join(ROOT, "app/sitemap.ts"), "utf8");
  assert.ok(sitemapSrc.includes("activeBundleWindowWhere()"));

  const slugApi = fs.readFileSync(path.join(ROOT, "app/api/products/[slug]/route.ts"), "utf8");
  assert.ok(slugApi.includes("isBundleWithinWindow(product)"));

  const productPage = fs.readFileSync(
    path.join(ROOT, "app/(store)/[locale]/products/[slug]/page.tsx"),
    "utf8"
  );
  assert.ok(productPage.includes("!isBundleWithinWindow(product)"));
  assert.ok(productPage.includes("This bundle is currently unavailable."));

  const cartValidate = fs.readFileSync(path.join(ROOT, "app/api/cart/validate/route.ts"), "utf8");
  assert.ok(cartValidate.includes("!isBundleWithinWindow(product)"));

  const orderCreate = fs.readFileSync(path.join(ROOT, "app/api/orders/route.ts"), "utf8");
  assert.ok(orderCreate.includes("!isBundleWithinWindow(product)"));
});

test("bundle UI: BundleBuilder shows EGP & % saving and ProductsTableClient shows price-change warning", () => {
  const builderSrc = fs.readFileSync(path.join(ROOT, "components/admin/BundleBuilder.tsx"), "utf8");
  assert.ok(builderSrc.includes("pricing.savingsAmount"));
  assert.ok(builderSrc.includes("pricing.savingsPercent"));

  const tableSrc = fs.readFileSync(
    path.join(ROOT, "components/admin/products/ProductsTableClient.tsx"),
    "utf8"
  );
  assert.ok(tableSrc.includes("bundlePricing?.needsReview"));
  assert.ok(tableSrc.includes("Component price changed"));
});

test("bundle out-of-stock components: identifies exact component names", () => {
  const missing = getBundleOutOfStockComponents([
    {
      quantity: 1,
      variant: { size: "50ml", stock: 5, product: { name: "Oud Royal", isActive: true } },
    },
    {
      quantity: 2,
      variant: { size: "100ml", stock: 1, product: { name: "Amber Musk", isActive: true } },
    },
  ]);
  assert.equal(missing.length, 1);
  assert.equal(missing[0].productName, "Amber Musk");
  assert.equal(missing[0].variantSize, "100ml");
});

test("low-stock threshold filter: includes <= threshold, excludes bundles, sorts ascending", () => {
  const result = filterLowStockProducts([
    {
      id: "1",
      name: "Normal Perfume",
      slug: "normal",
      type: "PERFUME",
      stock: 10,
      lowStockThreshold: 3,
      isActive: true,
      variants: [{ id: "v1", size: "50ml", stock: 10 }],
    },
    {
      id: "2",
      name: "Almost Out",
      slug: "almost-out",
      type: "PERFUME",
      stock: 2,
      lowStockThreshold: 3,
      isActive: true,
      variants: [{ id: "v2", size: "50ml", stock: 2 }],
    },
    {
      id: "3",
      name: "Bundle Ignored",
      slug: "bundle-ignored",
      type: "BUNDLE",
      stock: 0,
      lowStockThreshold: 3,
      isActive: true,
      variants: [{ id: "v3", size: "Bundle", stock: 0 }],
    },
    {
      id: "4",
      name: "Variant Low",
      slug: "variant-low",
      type: "SKINCARE",
      stock: 6,
      lowStockThreshold: 2,
      isActive: true,
      variants: [
        { id: "v4a", size: "30ml", stock: 5 },
        { id: "v4b", size: "50ml", stock: 1 },
      ],
    },
    {
      id: "5",
      name: "Draft Low Ignored",
      slug: "draft-low",
      type: "PERFUME",
      stock: 1,
      lowStockThreshold: 3,
      isActive: false,
      variants: [{ id: "v5", size: "50ml", stock: 1 }],
    },
  ]);

  assert.deepEqual(
    result.map((r) => r.id),
    ["2", "4"]
  );
  assert.equal(result[1].lowVariants.length, 1);
  assert.equal(result[1].lowVariants[0].size, "50ml");
});

test("CSV export neutralizes formula injection and CSV dry-run enforces rules", () => {
  const csv = buildProductsCsv([
    {
      slug: "oud-elixir",
      name: "=SUM(A1:A2)",
      type: "PERFUME",
      price: 1200,
      comparePrice: null,
      lowStockThreshold: 3,
      isActive: true,
      isFeatured: false,
      isBestSeller: false,
      isNew: false,
      imageUrl: "https://example.com/1.jpg",
      imageAlt: "Oud Elixir",
      description: "Rich oud",
      brand: { slug: "potion" },
      category: { slug: "perfumes" },
      variants: [{ size: "50ml", price: 1200, stock: 5, isDefault: true }],
    },
  ]);
  assert.ok(csv.includes("'=SUM(A1:A2)"), "Formula prefix must be neutralized with leading apostrophe");

  const existing = [
    {
      id: "p1",
      slug: "oud-elixir",
      name: "Oud Elixir",
      type: "PERFUME",
      price: 1200,
      comparePrice: null,
      lowStockThreshold: 3,
      isActive: true,
      isFeatured: false,
      isBestSeller: false,
      isNew: false,
      imageUrl: "https://example.com/1.jpg",
      imageAlt: "Oud Elixir",
      description: "Rich oud",
      brand: { id: "b1", slug: "potion" },
      category: { id: "c1", slug: "perfumes" },
      variants: [{ id: "v1", size: "50ml", price: 1200, stock: 5, isDefault: true }],
    },
  ];

  const importCsv = [
    "productSlug,productName,type,brandSlug,categorySlug,price,variantSize,variantPrice,variantStock,isActive,imageUrl,description",
    "oud-elixir,Oud Elixir,PERFUME,potion,perfumes,1200,50ml,1200,8,true,https://example.com/1.jpg,Rich oud",
    "new-scent,New Scent,PERFUME,potion,perfumes,900,100ml,900,4,true,https://example.com/2.jpg,Fresh scent",
    "bundle-pack,Bundle Pack,BUNDLE,potion,perfumes,1500,Bundle,1500,2,true,https://example.com/3.jpg,Should reject",
    "bad-brand,Bad Brand,PERFUME,unknown-brand,perfumes,500,50ml,500,1,true,https://example.com/4.jpg,Unknown brand",
    "http-img,Http Img,PERFUME,potion,perfumes,500,50ml,500,1,true,http://example.com/5.jpg,Non-https rejected",
    "neg-stock,Neg Stock,PERFUME,potion,perfumes,500,50ml,500,-2,true,https://example.com/6.jpg,Negative stock",
    "neg-price,Neg Price,PERFUME,potion,perfumes,-100,50ml,-100,1,true,https://example.com/7.jpg,Negative price",
  ].join("\n");

  const preview = previewProductsCsvImport(
    importCsv,
    existing,
    new Set(["potion"]),
    new Set(["perfumes"])
  );
  assert.equal(preview.error, undefined);
  assert.deepEqual(preview.summary, { new: 1, changed: 1, unchanged: 0, invalid: 5 });
  assert.equal(preview.rows[1].parsed?.isActive, false, "New imported products must default to Draft (isActive=false)");
  assert.equal(preview.rows[2].reason, "Bundles are not imported via CSV");
  assert.equal(preview.rows[4].reason, "imageUrl must be a valid https:// URL");
  assert.equal(preview.rows[5].reason, "variantStock must be a non-negative integer");
  assert.equal(preview.rows[6].reason, "Price and variantPrice must be positive numbers");

  const importRouteSrc = fs.readFileSync(path.join(ROOT, "app/api/admin/products/import/route.ts"), "utf8");
  assert.ok(
    importRouteSrc.includes("previewProductsCsvImport("),
    "Commit route must re-parse and re-validate CSV server-side"
  );

  // Enforce max 500 rows
  const tooManyRows = [
    "productSlug,productName,price,variantPrice,imageUrl",
    ...Array.from({ length: PRODUCT_CSV_MAX_ROWS + 1 }, (_, i) => `slug-${i},Prod ${i},100,100,https://example.com/a.jpg`),
  ].join("\n");
  const overLimit = previewProductsCsvImport(tooManyRows, [], new Set(), new Set());
  assert.ok(overLimit.error && overLimit.error.includes("500"));
});

test("new product form schema defaults isActive to false (Draft)", () => {
  const parsed = productFormSchema.parse({
    name: "Amber Test",
    slug: "amber-test",
    description: "Long enough description for test",
    imageUrl: "https://example.com/img.jpg",
  });
  assert.equal(parsed.isActive, false);
});
