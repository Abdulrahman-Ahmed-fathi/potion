import assert from "node:assert/strict";
import test from "node:test";
import {
  parseCsv,
  serializeMissingArCsv,
  validateImportCsv,
} from "../lib/missing-ar-csv.mjs";

test("serializeMissingArCsv and parseCsv preserve quotes, commas, newlines, and Arabic", () => {
  const rows = [
    {
      type: "product:name",
      id: "prod_1",
      englishText: 'Velvet, "Noir" Oud',
      arabicText: "عود مخملي",
    },
    {
      type: "product:description",
      id: "prod_1",
      englishText: "Line 1\nLine 2",
      arabicText: "",
    },
  ];

  const csv = serializeMissingArCsv(rows);
  const parsed = parseCsv(csv);
  assert.equal(parsed.length, 3);
  assert.deepEqual(parsed[0], ["type", "id", "English text", "Arabic text"]);
  assert.equal(parsed[1][2], 'Velvet, "Noir" Oud');
  assert.equal(parsed[1][3], "عود مخملي");
  assert.equal(parsed[2][2], "Line 1\nLine 2");
  assert.equal(parsed[2][3], "");
});

test("validateImportCsv skips empty Arabic rows and parses filled ones", () => {
  const csv = serializeMissingArCsv([
    { type: "category:name", id: "cat_1", englishText: "Perfumes", arabicText: "عطور" },
    { type: "brand:name", id: "br_1", englishText: "POTION", arabicText: "" },
  ]);
  const res = validateImportCsv(csv);
  assert.deepEqual(res.errors, []);
  assert.equal(res.skippedCount, 1);
  assert.equal(res.validRows.length, 1);
  assert.deepEqual(res.validRows[0], {
    lineNumber: 2,
    type: "category:name",
    model: "category",
    id: "cat_1",
    arField: "nameAr",
    value: "عطور",
  });
});

test("validateImportCsv rejects bad headers, unknown types, and missing IDs", () => {
  const badHeader = validateImportCsv("a,b,c,d\n");
  assert.equal(badHeader.errors.length, 1);

  const badRows = validateImportCsv(
    "type,id,English text,Arabic text\nunknown:field,123,Hi,مرحبا\ncategory:name,,Perfumes,عطور\n"
  );
  assert.equal(badRows.errors.length, 2);
  assert.match(badRows.errors[0], /unknown type/);
  assert.match(badRows.errors[1], /missing id/);
});
