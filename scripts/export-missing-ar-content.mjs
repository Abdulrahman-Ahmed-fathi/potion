import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import { FIELD_SPECS, serializeMissingArCsv } from "../lib/missing-ar-csv.mjs";

const prisma = new PrismaClient();
const OUTPUT_PATH = path.resolve(process.cwd(), "docs/arabic-final/missing-ar-content.csv");

const ARABIC_SCRIPT_RE = /[\u0600-\u06FF]/;
const IDENTICAL_BOTH_LANGS = new Set(["POTION"]);

function hasNonEmptyEnglish(type, val) {
  if (typeof val !== "string") return false;
  const trimmed = val.trim();
  if (!trimmed) return false;
  if (type === "setting:trustStripItems" && trimmed === "[]") return false;
  return true;
}

function isMissingArabic(val) {
  return typeof val !== "string" || val.trim().length === 0;
}

function hasPyramidNotes(record) {
  return (
    (typeof record.topNotes === "string" && record.topNotes.trim().length > 0) ||
    (typeof record.heartNotes === "string" && record.heartNotes.trim().length > 0) ||
    (typeof record.baseNotes === "string" && record.baseNotes.trim().length > 0)
  );
}

async function main() {
  const [categories, brands, products, settings] = await Promise.all([
    prisma.category.findMany({ orderBy: { name: "asc" } }),
    prisma.brand.findMany({ orderBy: { name: "asc" } }),
    prisma.product.findMany({ orderBy: { name: "asc" } }),
    prisma.siteSettings.findMany({ orderBy: { id: "asc" } }),
  ]);

  const rows = [];
  const englishMissingRows = [];

  const collect = (modelName, records) => {
    const specs = Object.entries(FIELD_SPECS).filter(([, spec]) => spec.model === modelName);
    for (const record of records) {
      for (const [type, spec] of specs) {
        if (type === "product:notes" && hasPyramidNotes(record)) {
          continue;
        }

        const rawEn = record[spec.enField];
        const rawAr = record[spec.arField];
        if (!hasNonEmptyEnglish(type, rawEn)) continue;

        const enVal = rawEn.trim();
        const arVal = typeof rawAr === "string" ? rawAr.trim() : "";

        // Skip values that are identical in both languages (e.g. POTION)
        if (IDENTICAL_BOTH_LANGS.has(enVal) || (arVal && enVal === arVal)) {
          continue;
        }

        // If an English field contains Arabic script, report "English missing" and move Arabic text to Arabic column
        if (ARABIC_SCRIPT_RE.test(enVal)) {
          const entry = {
            type,
            id: record.id,
            englishText: "English missing",
            arabicText: arVal || enVal,
          };
          rows.push(entry);
          englishMissingRows.push({ type, id: record.id, movedArabicText: entry.arabicText });
          continue;
        }

        if (isMissingArabic(arVal)) {
          rows.push({
            type,
            id: record.id,
            englishText: enVal,
            arabicText: "",
          });
        }
      }
    }
  };

  collect("category", categories);
  collect("brand", brands);
  collect("product", products);
  collect("siteSettings", settings);

  fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
  fs.writeFileSync(OUTPUT_PATH, serializeMissingArCsv(rows), "utf8");

  const summary = rows.reduce((acc, r) => {
    const group = r.type.split(":")[0];
    acc[group] = (acc[group] || 0) + 1;
    return acc;
  }, {});

  console.log(`Exported ${rows.length} entries to ${path.relative(process.cwd(), OUTPUT_PATH)}`);
  console.log("Breakdown:", JSON.stringify(summary));
  if (englishMissingRows.length > 0) {
    console.log(`English missing (Arabic script found in English field): ${englishMissingRows.length}`);
    for (const item of englishMissingRows) {
      console.log(`  - ${item.type} (${item.id}): ${item.movedArabicText}`);
    }
  }
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
