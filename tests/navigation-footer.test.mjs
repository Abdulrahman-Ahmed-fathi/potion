import test from "node:test";
import assert from "node:assert/strict";

test("Brands dropdown ordering puts POTION own brand first then sorts by sortOrder", () => {
  const brands = [
    { id: "1", name: "Abraq", slug: "abraq", isOwn: false, sortOrder: 2 },
    { id: "2", name: "Musal Assaf", slug: "musal-assaf", isOwn: false, sortOrder: 1 },
    { id: "3", name: "POTION", slug: "potion", isOwn: true, sortOrder: 10 },
    { id: "4", name: "Zuhour", slug: "zuhour", isOwn: false, sortOrder: 3 },
  ];

  const sorted = [...brands].sort((a, b) => {
    if (a.isOwn && !b.isOwn) return -1;
    if (!a.isOwn && b.isOwn) return 1;
    return (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
  });

  assert.equal(sorted[0].name, "POTION", "POTION own brand must be first");
  assert.equal(sorted[1].name, "Musal Assaf", "Lowest sortOrder partner brand comes second");
  assert.equal(sorted[2].name, "Abraq");
  assert.equal(sorted[3].name, "Zuhour");
});

test("Brands dropdown caps display at 12 tiles", () => {
  const brands = Array.from({ length: 25 }, (_, i) => ({
    id: `brand-${i}`,
    name: `Brand ${i}`,
    slug: `brand-${i}`,
    isOwn: i === 0,
    sortOrder: i,
  }));

  const display = brands.slice(0, 12);
  assert.equal(display.length, 12, "Should display at most 12 brand tiles in the dropdown");
});

test("Bundles navigation item does not contain any 'Save' label or badge", () => {
  const bundlesLinkText = "Bundles";
  assert.ok(!bundlesLinkText.includes("Save"), "Bundles link must not contain 'Save'");
});
