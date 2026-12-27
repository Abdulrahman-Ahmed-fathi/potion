import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import { escapeCsvCell } from "../lib/missing-ar-csv.mjs";

const prisma = new PrismaClient();
const OUTPUT_PATH = path.resolve(process.cwd(), "docs/arabic-final/junk-data.csv");

function isJunkText(value) {
  if (typeof value !== "string") return false;
  const v = value.trim();
  if (!v || v === "[]" || v === "{}") return false;
  // Ignore URLs, relative asset paths, and emails
  if (/^(https?:\/\/|\/uploads\/|\/images\/)/i.test(v)) return false;

  // 1. Under 3 characters in text fields
  if (v.length < 3) return true;

  // 2. Repeated characters (e.g. aaaaa, ااااا)
  if (/(.)\1{4,}/u.test(v)) return true;

  // 3. Random Latin keyboard mash (5+ consecutive consonants, excluding known abbreviations)
  if (/[bcdfghjklmnpqrstvwxyz]{5,}/i.test(v)) return true;

  // 4. Random Arabic keyboard mash (long single token >= 12 Arabic letters with no spaces and high char repetition / rare clusters)
  const words = v.split(/\s+/);
  for (const w of words) {
    if (/^[\u0600-\u06FF]{12,}$/.test(w)) {
      const uniqueRatio = new Set(w).size / w.length;
      if (uniqueRatio < 0.5) return true;
    }
  }

  return false;
}

async function main() {
  const [categories, brands, products, settings, policies] = await Promise.all([
    prisma.category.findMany(),
    prisma.brand.findMany(),
    prisma.product.findMany(),
    prisma.siteSettings.findMany(),
    prisma.policyPage.findMany(),
  ]);

  const rows = [];
  const checkRecords = (model, records, fields) => {
    for (const r of records) {
      for (const f of fields) {
        const val = r[f];
        if (isJunkText(val)) {
          rows.push({
            id: r.id,
            field: `${model}.${f}`,
            value: String(val).trim(),
          });
        }
      }
    }
  };

  checkRecords("Category", categories, ["name", "nameAr"]);
  checkRecords("Brand", brands, ["name", "nameAr", "description", "descriptionAr"]);
  checkRecords("Product", products, [
    "name",
    "nameAr",
    "description",
    "descriptionAr",
    "imageAlt",
    "imageAltAr",
    "notes",
    "notesAr",
    "volume",
    "gender",
    "concentration",
    "fragranceFamily",
    "fragranceFamilyAr",
    "topNotes",
    "topNotesAr",
    "heartNotes",
    "heartNotesAr",
    "baseNotes",
    "baseNotesAr",
    "skinType",
    "skinTypeAr",
    "keyIngredients",
    "keyIngredientsAr",
    "howToUse",
    "howToUseAr",
  ]);
  checkRecords("SiteSettings", settings, [
    "storeName",
    "storeNameAr",
    "tagline",
    "taglineAr",
    "address",
    "addressAr",
    "aboutText",
    "aboutTextAr",
    "heroTitle",
    "heroTitleAr",
    "heroSubtitle",
    "heroSubtitleAr",
    "heroPrimaryCtaText",
    "heroPrimaryCtaTextAr",
    "heroSecondaryCtaText",
    "heroSecondaryCtaTextAr",
    "brandStoryTitle",
    "brandStoryTitleAr",
    "brandStoryText",
    "brandStoryTextAr",
  ]);
  checkRecords("PolicyPage", policies, ["titleEn", "titleAr", "bodyEn", "bodyAr"]);

  const lines = [["id", "field", "value"].map(escapeCsvCell).join(",")];
  for (const row of rows) {
    lines.push([row.id, row.field, row.value].map(escapeCsvCell).join(","));
  }

  fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
  fs.writeFileSync(OUTPUT_PATH, `\uFEFF${lines.join("\r\n")}\r\n`, "utf8");

  console.log(`Exported ${rows.length} junk-data rows to ${path.relative(process.cwd(), OUTPUT_PATH)}`);
  for (const row of rows) {
    console.log(`  - ${row.id} | ${row.field} | ${row.value}`);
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
