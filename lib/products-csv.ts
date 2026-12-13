import { escapeCsvField } from "@/lib/csv";
import { slugOrFallback } from "@/lib/utils";
import type { ProductType } from "@/lib/validations";

export const PRODUCT_CSV_MAX_BYTES = 2 * 1024 * 1024; // 2 MB
export const PRODUCT_CSV_MAX_ROWS = 500;

export const PRODUCT_CSV_HEADERS = [
  "productSlug",
  "productName",
  "type",
  "brandSlug",
  "categorySlug",
  "price",
  "comparePrice",
  "lowStockThreshold",
  "isActive",
  "isFeatured",
  "isBestSeller",
  "isNew",
  "imageUrl",
  "imageAlt",
  "description",
  "variantSize",
  "variantPrice",
  "variantStock",
  "variantIsDefault",
] as const;

export interface ExportableProductRow {
  slug: string;
  name: string;
  type: string;
  price: number;
  comparePrice: number | null;
  lowStockThreshold: number;
  isActive: boolean;
  isFeatured: boolean;
  isBestSeller: boolean;
  isNew: boolean;
  imageUrl: string;
  imageAlt: string | null;
  description: string;
  brand?: { slug: string } | null;
  category?: { slug: string } | null;
  variants: Array<{
    size: string;
    price: number;
    stock: number;
    isDefault: boolean;
  }>;
}

export function buildProductsCsv(products: ExportableProductRow[]): string {
  const lines: string[] = [PRODUCT_CSV_HEADERS.join(",")];

  for (const p of products) {
    const variants =
      p.variants.length > 0
        ? p.variants
        : [{ size: "Standard", price: p.price, stock: 0, isDefault: true }];

    for (const v of variants) {
      const row = [
        p.slug,
        p.name,
        p.type,
        p.brand?.slug ?? "",
        p.category?.slug ?? "",
        p.price,
        p.comparePrice ?? "",
        p.lowStockThreshold,
        p.isActive,
        p.isFeatured,
        p.isBestSeller,
        p.isNew,
        p.imageUrl,
        p.imageAlt ?? p.name,
        p.description,
        v.size,
        v.price,
        v.stock,
        v.isDefault,
      ].map(escapeCsvField);
      lines.push(row.join(","));
    }
  }

  return `\uFEFF${lines.join("\r\n")}`;
}

export interface ParsedCsvRow {
  rowNumber: number;
  productSlug: string;
  productName: string;
  type: ProductType | string;
  brandSlug: string;
  categorySlug: string;
  price: number;
  comparePrice: number | null;
  lowStockThreshold: number;
  isActive: boolean;
  isFeatured: boolean;
  isBestSeller: boolean;
  isNew: boolean;
  imageUrl: string;
  imageAlt: string;
  description: string;
  variantSize: string;
  variantPrice: number;
  variantStock: number;
  variantIsDefault: boolean;
}

export type CsvPreviewStatus = "new" | "changed" | "unchanged" | "invalid";

export interface CsvPreviewRow {
  rowNumber: number;
  productSlug: string;
  variantSize: string;
  productName: string;
  status: CsvPreviewStatus;
  reason?: string;
  changes?: string[];
  parsed?: ParsedCsvRow;
}

export interface ExistingProductForCsv {
  id: string;
  slug: string;
  name: string;
  type: string;
  price: number;
  comparePrice: number | null;
  lowStockThreshold: number;
  isActive: boolean;
  isFeatured: boolean;
  isBestSeller: boolean;
  isNew: boolean;
  imageUrl: string;
  imageAlt: string | null;
  description: string;
  brand?: { id: string; slug: string } | null;
  category?: { id: string; slug: string } | null;
  variants: Array<{
    id: string;
    size: string;
    price: number;
    stock: number;
    isDefault: boolean;
  }>;
}

const ALLOWED_TYPES = new Set(["PERFUME", "SKINCARE", "BODY_CARE", "GIFT_SET"]);

/**
 * RFC 4180-compatible CSV parser supporting quoted fields, embedded commas,
 * escaped quotes (""), and CRLF/LF newlines.
 */
export function parseCsvMatrix(csvText: string): string[][] {
  const text = csvText.replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\r") {
      if (text[i + 1] === "\n") i += 1;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else if (ch === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows.filter((r) => r.some((cell) => cell.trim() !== ""));
}

function parseBool(raw: string | undefined, fallback: boolean): boolean {
  if (!raw || !raw.trim()) return fallback;
  const norm = raw.trim().toLowerCase();
  if (norm === "true" || norm === "1" || norm === "yes") return true;
  if (norm === "false" || norm === "0" || norm === "no") return false;
  return fallback;
}

function stripFormulaGuard(raw: string): string {
  // If an exported CSV had a leading apostrophe to neutralize Excel formulas, keep clean value or trim
  return raw.trim();
}

export function previewProductsCsvImport(
  csvText: string,
  existingProducts: ExistingProductForCsv[],
  validBrandSlugs: Set<string>,
  validCategorySlugs: Set<string>
): {
  error?: string;
  rows: CsvPreviewRow[];
  summary: { new: number; changed: number; unchanged: number; invalid: number };
} {
  const byteSize = Buffer.byteLength(csvText, "utf8");
  if (byteSize > PRODUCT_CSV_MAX_BYTES) {
    return {
      error: `CSV file exceeds the 2 MB limit (${(byteSize / (1024 * 1024)).toFixed(2)} MB).`,
      rows: [],
      summary: { new: 0, changed: 0, unchanged: 0, invalid: 0 },
    };
  }

  const matrix = parseCsvMatrix(csvText);
  if (matrix.length < 2) {
    return {
      error: "CSV must include a header row and at least one data row.",
      rows: [],
      summary: { new: 0, changed: 0, unchanged: 0, invalid: 0 },
    };
  }

  const headers = matrix[0].map((h) => h.trim());
  const dataRows = matrix.slice(1);
  if (dataRows.length > PRODUCT_CSV_MAX_ROWS) {
    return {
      error: `CSV exceeds the maximum of ${PRODUCT_CSV_MAX_ROWS} rows (found ${dataRows.length}).`,
      rows: [],
      summary: { new: 0, changed: 0, unchanged: 0, invalid: 0 },
    };
  }

  const idx = new Map<string, number>();
  headers.forEach((h, i) => idx.set(h, i));

  if (!idx.has("productSlug") || !idx.has("productName")) {
    return {
      error: "Missing required CSV headers: productSlug, productName.",
      rows: [],
      summary: { new: 0, changed: 0, unchanged: 0, invalid: 0 },
    };
  }

  const existingBySlug = new Map<string, ExistingProductForCsv>();
  for (const p of existingProducts) {
    existingBySlug.set(p.slug.toLowerCase(), p);
  }

  const seenKeys = new Set<string>();
  const previewRows: CsvPreviewRow[] = [];

  for (let i = 0; i < dataRows.length; i++) {
    const rawRow = dataRows[i];
    const rowNumber = i + 2;
    const get = (col: string) => {
      const pos = idx.get(col);
      return pos === undefined ? "" : stripFormulaGuard(rawRow[pos] ?? "");
    };

    const rawSlug = get("productSlug");
    const productSlug = slugOrFallback(rawSlug, "") || rawSlug.toLowerCase();
    const productName = get("productName");
    const type = (get("type") || "PERFUME").toUpperCase();
    const variantSize = get("variantSize") || "Standard";
    const matchKey = `${productSlug}::${variantSize.toLowerCase()}`;

    if (!productSlug) {
      previewRows.push({
        rowNumber,
        productSlug: rawSlug,
        variantSize,
        productName,
        status: "invalid",
        reason: "Missing productSlug",
      });
      continue;
    }

    if (!productName) {
      previewRows.push({
        rowNumber,
        productSlug,
        variantSize,
        productName,
        status: "invalid",
        reason: "Missing productName",
      });
      continue;
    }

    if (type === "BUNDLE") {
      previewRows.push({
        rowNumber,
        productSlug,
        variantSize,
        productName,
        status: "invalid",
        reason: "Bundles are not imported via CSV",
      });
      continue;
    }

    if (!ALLOWED_TYPES.has(type)) {
      previewRows.push({
        rowNumber,
        productSlug,
        variantSize,
        productName,
        status: "invalid",
        reason: `Unsupported product type "${type}"`,
      });
      continue;
    }

    if (seenKeys.has(matchKey)) {
      previewRows.push({
        rowNumber,
        productSlug,
        variantSize,
        productName,
        status: "invalid",
        reason: `Duplicate matching key (${productSlug} + ${variantSize}) in CSV`,
      });
      continue;
    }
    seenKeys.add(matchKey);

    const existing = existingBySlug.get(productSlug);
    if (existing && existing.type === "BUNDLE") {
      previewRows.push({
        rowNumber,
        productSlug,
        variantSize,
        productName,
        status: "invalid",
        reason: "Bundles are not imported via CSV",
      });
      continue;
    }

    const brandSlug = get("brandSlug").toLowerCase();
    if (brandSlug && !validBrandSlugs.has(brandSlug)) {
      previewRows.push({
        rowNumber,
        productSlug,
        variantSize,
        productName,
        status: "invalid",
        reason: `Unknown brandSlug "${brandSlug}"`,
      });
      continue;
    }

    const categorySlug = get("categorySlug").toLowerCase();
    if (categorySlug && !validCategorySlugs.has(categorySlug)) {
      previewRows.push({
        rowNumber,
        productSlug,
        variantSize,
        productName,
        status: "invalid",
        reason: `Unknown categorySlug "${categorySlug}"`,
      });
      continue;
    }

    const price = Number(get("price") || get("variantPrice"));
    const variantPrice = Number(get("variantPrice") || get("price"));
    if (!Number.isFinite(price) || price <= 0 || !Number.isFinite(variantPrice) || variantPrice <= 0) {
      previewRows.push({
        rowNumber,
        productSlug,
        variantSize,
        productName,
        status: "invalid",
        reason: "Price and variantPrice must be positive numbers",
      });
      continue;
    }

    const comparePriceRaw = get("comparePrice");
    const comparePrice = comparePriceRaw ? Number(comparePriceRaw) : null;
    if (comparePrice !== null && (!Number.isFinite(comparePrice) || comparePrice < 0)) {
      previewRows.push({
        rowNumber,
        productSlug,
        variantSize,
        productName,
        status: "invalid",
        reason: "comparePrice must be a valid non-negative number",
      });
      continue;
    }

    const thresholdRaw = get("lowStockThreshold");
    const lowStockThreshold = thresholdRaw ? Math.trunc(Number(thresholdRaw)) : 3;
    if (!Number.isFinite(lowStockThreshold) || lowStockThreshold < 0) {
      previewRows.push({
        rowNumber,
        productSlug,
        variantSize,
        productName,
        status: "invalid",
        reason: "lowStockThreshold must be a non-negative integer",
      });
      continue;
    }

    const stockRaw = get("variantStock");
    const variantStock = stockRaw ? Math.trunc(Number(stockRaw)) : 0;
    if (!Number.isFinite(variantStock) || variantStock < 0) {
      previewRows.push({
        rowNumber,
        productSlug,
        variantSize,
        productName,
        status: "invalid",
        reason: "variantStock must be a non-negative integer",
      });
      continue;
    }

    const imageUrl = get("imageUrl") || existing?.imageUrl || "";
    let isValidHttpsUrl = false;
    if (imageUrl) {
      try {
        const parsedUrl = new URL(imageUrl);
        isValidHttpsUrl = parsedUrl.protocol === "https:";
      } catch {
        isValidHttpsUrl = false;
      }
    }
    if (!isValidHttpsUrl) {
      previewRows.push({
        rowNumber,
        productSlug,
        variantSize,
        productName,
        status: "invalid",
        reason: "imageUrl must be a valid https:// URL",
      });
      continue;
    }

    const description = get("description") || existing?.description || productName;
    const imageAlt = get("imageAlt") || existing?.imageAlt || productName;
    const parsed: ParsedCsvRow = {
      rowNumber,
      productSlug,
      productName,
      type: type as ProductType,
      brandSlug,
      categorySlug,
      price,
      comparePrice,
      lowStockThreshold,
      isActive: existing ? parseBool(get("isActive"), existing.isActive) : false,
      isFeatured: parseBool(get("isFeatured"), existing?.isFeatured ?? false),
      isBestSeller: parseBool(get("isBestSeller"), existing?.isBestSeller ?? false),
      isNew: parseBool(get("isNew"), existing?.isNew ?? false),
      imageUrl,
      imageAlt,
      description,
      variantSize,
      variantPrice,
      variantStock,
      variantIsDefault: parseBool(get("variantIsDefault"), false),
    };

    if (!existing) {
      previewRows.push({
        rowNumber,
        productSlug,
        variantSize,
        productName,
        status: "new",
        parsed,
      });
      continue;
    }

    const existingVariant = existing.variants.find(
      (v) => v.size.trim().toLowerCase() === variantSize.toLowerCase()
    );

    if (!existingVariant) {
      previewRows.push({
        rowNumber,
        productSlug,
        variantSize,
        productName,
        status: "new",
        changes: [`New variant "${variantSize}"`],
        parsed,
      });
      continue;
    }

    const changes: string[] = [];
    if (existing.name !== parsed.productName) changes.push("name");
    if (existing.price !== parsed.price) changes.push(`price (${existing.price} -> ${parsed.price})`);
    if (existing.lowStockThreshold !== parsed.lowStockThreshold) changes.push("lowStockThreshold");
    if (existing.isActive !== parsed.isActive) changes.push("isActive");
    if (existingVariant.price !== parsed.variantPrice) {
      changes.push(`variantPrice (${existingVariant.price} -> ${parsed.variantPrice})`);
    }
    if (existingVariant.stock !== parsed.variantStock) {
      changes.push(`stock (${existingVariant.stock} -> ${parsed.variantStock})`);
    }

    previewRows.push({
      rowNumber,
      productSlug,
      variantSize,
      productName,
      status: changes.length > 0 ? "changed" : "unchanged",
      changes,
      parsed,
    });
  }

  const summary = {
    new: previewRows.filter((r) => r.status === "new").length,
    changed: previewRows.filter((r) => r.status === "changed").length,
    unchanged: previewRows.filter((r) => r.status === "unchanged").length,
    invalid: previewRows.filter((r) => r.status === "invalid").length,
  };

  return { rows: previewRows, summary };
}
