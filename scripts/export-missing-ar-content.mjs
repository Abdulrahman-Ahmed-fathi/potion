import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import { FIELD_SPECS, serializeMissingArCsv } from "../lib/missing-ar-csv.mjs";

const prisma = new PrismaClient();
const OUTPUT_PATH = path.resolve(process.cwd(), "docs/arabic-final/missing-ar-content.csv");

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

async function main() {
  const [categories, brands, products, settings] = await Promise.all([
    prisma.category.findMany({ orderBy: { name: "asc" } }),
    prisma.brand.findMany({ orderBy: { name: "asc" } }),
    prisma.product.findMany({ orderBy: { name: "asc" } }),
    prisma.siteSettings.findMany({ orderBy: { id: "asc" } }),
  ]);

  const rows = [];

  const collect = (modelName, records) => {
    const specs = Object.entries(FIELD_SPECS).filter(([, spec]) => spec.model === modelName);
    for (const record of records) {
      for (const [type, spec] of specs) {
        const enVal = record[spec.enField];
        const arVal = record[spec.arField];
        if (hasNonEmptyEnglish(type, enVal) && isMissingArabic(arVal)) {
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

  console.log(`Exported ${rows.length} missing Arabic entries to ${path.relative(process.cwd(), OUTPUT_PATH)}`);
  console.log("Breakdown:", JSON.stringify(summary));
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
