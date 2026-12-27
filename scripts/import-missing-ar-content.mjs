import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import { validateImportCsv } from "../lib/missing-ar-csv.mjs";

const prisma = new PrismaClient();

function parseArgs(argv) {
  let filePath = path.resolve(process.cwd(), "docs/arabic-final/missing-ar-content.csv");
  let dryRun = false;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--file" && argv[i + 1]) {
      filePath = path.resolve(process.cwd(), argv[i + 1]);
      i++;
    } else if (argv[i] === "--dry-run") {
      dryRun = true;
    }
  }
  return { filePath, dryRun };
}

async function main() {
  const { filePath, dryRun } = parseArgs(process.argv.slice(2));
  if (!fs.existsSync(filePath)) {
    console.error(`CSV file not found: ${filePath}`);
    process.exit(1);
  }

  const rawText = fs.readFileSync(filePath, "utf8");
  const { validRows, skippedCount, errors } = validateImportCsv(rawText);

  if (errors.length > 0) {
    console.error("CSV validation failed:");
    for (const err of errors) console.error(" -", err);
    process.exit(1);
  }

  if (validRows.length === 0) {
    console.log(`No filled Arabic entries to import (${skippedCount} empty rows skipped).`);
    return;
  }

  // Group updates by (model, id) and verify each record exists in DB
  const grouped = new Map();
  for (const row of validRows) {
    const key = `${row.model}:${row.id}`;
    if (!grouped.has(key)) {
      grouped.set(key, { model: row.model, id: row.id, data: {} });
    }
    grouped.get(key).data[row.arField] = row.value;
  }

  const missingIds = [];
  for (const entry of grouped.values()) {
    const found = await prisma[entry.model].findUnique({
      where: { id: entry.id },
      select: { id: true },
    });
    if (!found) {
      missingIds.push(`${entry.model}:${entry.id}`);
    }
  }

  if (missingIds.length > 0) {
    console.error("Import aborted; unknown record IDs in CSV:");
    for (const m of missingIds) console.error(" -", m);
    process.exit(1);
  }

  if (dryRun) {
    console.log(
      `Dry run passed: ${validRows.length} fields across ${grouped.size} records ready to update (${skippedCount} empty rows skipped).`
    );
    return;
  }

  await prisma.$transaction(
    Array.from(grouped.values()).map((entry) =>
      prisma[entry.model].update({
        where: { id: entry.id },
        data: entry.data,
      })
    )
  );

  console.log(
    `Imported ${validRows.length} Arabic fields across ${grouped.size} records (${skippedCount} empty rows skipped).`
  );
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
