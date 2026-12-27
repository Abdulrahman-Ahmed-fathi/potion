export const CSV_HEADERS = ["type", "id", "English text", "Arabic text"];

export const FIELD_SPECS = {
  "category:name": { model: "category", enField: "name", arField: "nameAr" },
  "brand:name": { model: "brand", enField: "name", arField: "nameAr" },
  "brand:description": { model: "brand", enField: "description", arField: "descriptionAr" },
  "product:name": { model: "product", enField: "name", arField: "nameAr" },
  "product:description": { model: "product", enField: "description", arField: "descriptionAr" },
  "product:imageAlt": { model: "product", enField: "imageAlt", arField: "imageAltAr" },
  "product:notes": { model: "product", enField: "notes", arField: "notesAr" },
  "product:fragranceFamily": { model: "product", enField: "fragranceFamily", arField: "fragranceFamilyAr" },
  "product:topNotes": { model: "product", enField: "topNotes", arField: "topNotesAr" },
  "product:heartNotes": { model: "product", enField: "heartNotes", arField: "heartNotesAr" },
  "product:baseNotes": { model: "product", enField: "baseNotes", arField: "baseNotesAr" },
  "product:skinType": { model: "product", enField: "skinType", arField: "skinTypeAr" },
  "product:keyIngredients": { model: "product", enField: "keyIngredients", arField: "keyIngredientsAr" },
  "product:howToUse": { model: "product", enField: "howToUse", arField: "howToUseAr" },
  "setting:storeName": { model: "siteSettings", enField: "storeName", arField: "storeNameAr" },
  "setting:tagline": { model: "siteSettings", enField: "tagline", arField: "taglineAr" },
  "setting:address": { model: "siteSettings", enField: "address", arField: "addressAr" },
  "setting:aboutText": { model: "siteSettings", enField: "aboutText", arField: "aboutTextAr" },
  "setting:heroTitle": { model: "siteSettings", enField: "heroTitle", arField: "heroTitleAr" },
  "setting:heroSubtitle": { model: "siteSettings", enField: "heroSubtitle", arField: "heroSubtitleAr" },
  "setting:heroPrimaryCtaText": { model: "siteSettings", enField: "heroPrimaryCtaText", arField: "heroPrimaryCtaTextAr" },
  "setting:heroSecondaryCtaText": { model: "siteSettings", enField: "heroSecondaryCtaText", arField: "heroSecondaryCtaTextAr" },
  "setting:trustStripItems": { model: "siteSettings", enField: "trustStripItems", arField: "trustStripItemsAr" },
  "setting:brandStoryTitle": { model: "siteSettings", enField: "brandStoryTitle", arField: "brandStoryTitleAr" },
  "setting:brandStoryText": { model: "siteSettings", enField: "brandStoryText", arField: "brandStoryTextAr" },
};

export function escapeCsvCell(value) {
  const str = value == null ? "" : String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function serializeMissingArCsv(rows) {
  const lines = [CSV_HEADERS.map(escapeCsvCell).join(",")];
  for (const row of rows) {
    lines.push(
      [row.type, row.id, row.englishText, row.arabicText ?? ""]
        .map(escapeCsvCell)
        .join(",")
    );
  }
  return `\uFEFF${lines.join("\r\n")}\r\n`;
}

export function parseCsv(rawText) {
  const text = rawText.replace(/^\uFEFF/, "");
  const rows = [];
  let row = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\r") {
      if (text[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else if (ch === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += ch;
    }
  }

  if (inQuotes) {
    throw new Error("Malformed CSV: unterminated quoted field");
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }

  return rows.filter((r) => r.some((c) => c.length > 0));
}

export function validateImportCsv(rawText) {
  const parsed = parseCsv(rawText);
  if (parsed.length === 0) {
    return { validRows: [], skippedCount: 0, errors: ["CSV file is empty"] };
  }

  const header = parsed[0].map((h) => h.trim());
  const headerMismatch =
    header.length !== CSV_HEADERS.length ||
    CSV_HEADERS.some((expected, idx) => header[idx] !== expected);
  if (headerMismatch) {
    return {
      validRows: [],
      skippedCount: 0,
      errors: [`Invalid CSV header. Expected: ${CSV_HEADERS.join(",")}`],
    };
  }

  const validRows = [];
  const errors = [];
  let skippedCount = 0;

  for (let i = 1; i < parsed.length; i++) {
    const lineNumber = i + 1;
    const cols = parsed[i];
    if (cols.length !== CSV_HEADERS.length) {
      errors.push(`Line ${lineNumber}: expected ${CSV_HEADERS.length} columns, got ${cols.length}`);
      continue;
    }

    const [rawType, rawId, , rawArabic] = cols;
    const type = rawType.trim();
    const id = rawId.trim();
    const arabicText = rawArabic.trim();

    const spec = FIELD_SPECS[type];
    if (!spec) {
      errors.push(`Line ${lineNumber}: unknown type "${type}"`);
      continue;
    }
    if (!id) {
      errors.push(`Line ${lineNumber}: missing id for type "${type}"`);
      continue;
    }

    if (!arabicText) {
      skippedCount++;
      continue;
    }

    validRows.push({
      lineNumber,
      type,
      model: spec.model,
      id,
      arField: spec.arField,
      value: arabicText,
    });
  }

  return { validRows, skippedCount, errors };
}
