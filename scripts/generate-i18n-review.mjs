import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { getEmailCopy, getEmailStatus } from "../lib/email/copy.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const en = JSON.parse(fs.readFileSync(path.join(root, "messages/en.json"), "utf8"));
const ar = JSON.parse(fs.readFileSync(path.join(root, "messages/ar.json"), "utf8"));
const review = path.join(root, "docs/i18n-review.md");

function escapeCell(value) {
  return String(value ?? "").replaceAll("|", "\\|").replaceAll("\n", "<br>");
}

export function flatten(value, prefix = "") {
  const entries = [];
  for (const [key, item] of Object.entries(value ?? {})) {
    const full = prefix ? `${prefix}.${key}` : key;
    if (item && typeof item === "object" && !Array.isArray(item)) entries.push(...flatten(item, full));
    else entries.push([full, item]);
  }
  return entries;
}

function table(rows) {
  const lines = ["| Key | English source | Arabic for review |", "| --- | --- | --- |"];
  for (const [key, source, translation] of rows) {
    lines.push(`| ${escapeCell(key)} | ${escapeCell(source)} | ${escapeCell(translation)} |`);
  }
  return lines.join("\n");
}

function walk(dir, acc = []) {
  if (!fs.existsSync(dir)) return acc;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, acc);
    else if (/\.(tsx|ts)$/.test(entry.name)) acc.push(full);
  }
  return acc;
}

const STRING = String.raw`(?:"((?:\\.|[^"\\])*)"|'((?:\\.|[^'\\])*)')`;
const AR_GUARD = String.raw`(?:ar|locale\s*===\s*"ar")`;

function unquote(match) {
  return (match[1] ?? match[2] ?? "").replace(/\\n/g, "\n").replace(/\\"/g, '"').replace(/\\'/g, "'");
}

export function extractInlinePairs(source, rel) {
  const rows = [];
  const seen = new Set();
  const add = (key, english, arabic) => {
    const id = `${key}|${english}|${arabic}`;
    if (seen.has(id) || !english || !arabic) return;
    seen.add(id);
    rows.push([key, english, arabic]);
  };

  const mapRe =
    /\{\s*((?:(?:[A-Za-z_][A-Za-z0-9_]*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')\s*:\s*(?:"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')\s*,?\s*){2,})\}/g;
  let mapMatch;
  while ((mapMatch = mapRe.exec(source))) {
    const body = mapMatch[1];
    if (!/[\u0600-\u06FF]/.test(body)) continue;
    const pairRe = /([A-Za-z_][A-Za-z0-9_]*|"((?:\\.|[^"\\])*)"|'((?:\\.|[^'\\])*)')\s*:\s*(?:"((?:\\.|[^"\\])*)"|'((?:\\.|[^'\\])*)')/g;
    let pair;
    while ((pair = pairRe.exec(body))) {
      const key = pair[2] ?? pair[3] ?? pair[1];
      const arabic = pair[4] ?? pair[5];
      if (!/[\u0600-\u06FF]/.test(arabic)) continue;
      let english = key.replaceAll("_", " ");
      const line = source.slice(0, mapMatch.index).split(/\n/).length;
      const typeLabels = {
        PERFUME: "Perfumes", SKINCARE: "Skincare", HAIRCARE: "Haircare",
        BODYCARE: "Body Care", BUNDLE: "Bundles",
      };
      if (rel.endsWith("FilterSidebar.tsx")) english = typeLabels[key] ?? english;
      if (rel.endsWith("ShopByTypeSection.tsx")) {
        if (line >= 360 && line < 371) {
          english = ({ PERFUME: "Perfumes", SKINCARE: "Skincare", HAIRCARE: "Haircare", BODYCARE: "Body Care", BUNDLE: "Value Bundles" })[key] ?? english;
        } else if (line >= 371 && line < 380) {
          english = ({ PERFUME: "House creations & curated originals", SKINCARE: "Cleansers, toners & active serums", HAIRCARE: "Botanical oils & restorative masks", BODYCARE: "Velvet body lotions & washes", BUNDLE: "Curated sets with built-in savings" })[key] ?? english;
        }
      }
      add(`${rel}:map.${key}`, english, arabic);
    }
  }

  const ternaries = [
    new RegExp(`${AR_GUARD}\\s*\\?\\s*${STRING}\\s*:\\s*${STRING}`, "g"),
    new RegExp(`${STRING}\\s*:\\s*${STRING}(?=[^\\n]*${AR_GUARD})`, "g"),
  ];
  for (const [index, re] of ternaries.entries()) {
    let match;
    while ((match = re.exec(source))) {
      const a = unquote(match);
      const b = match[3] ?? match[4];
      const second = (b ?? "").replace(/\\n/g, "\n");
      const arabic = index === 0 ? a : second;
      const english = index === 0 ? second : a;
      if (/[\u0600-\u06FF]/.test(arabic) && /[A-Za-z]/.test(english)) {
        add(`${rel}:${source.slice(0, match.index).split(/\n/).length}`, english, arabic);
      }
    }
  }

  const copyRe = /(\w+)\s*:\s*\[\s*"((?:\\.|[^"\\])*)"\s*,\s*"((?:\\.|[^"\\])*)"\s*\]/g;
  let copy;
  while ((copy = copyRe.exec(source))) {
    if (/[\u0600-\u06FF]/.test(copy[3])) add(`${rel}:storeCopy.${copy[1]}`, copy[2], copy[3]);
  }

  return rows;
}

function screenFor(key) {
  if (key.startsWith("common.")) return "common";
  if (key.startsWith("store.")) return key.split(".").slice(0, 2).join(".");
  if (key.startsWith("emails.")) return "emails";
  if (key.startsWith("admin.toasts.")) return "admin.toasts";
  if (!key.startsWith("admin.crud.")) return key.split(".").slice(0, 2).join(".");
  if (/shipping|feeMissing|allGovernorates/.test(key)) return "admin.shipping";
  if (/settings|visible|hero|primary|secondary|title|description|brandStory|lightSurface|footerBackground|identity|storeName|tagline|contact|whatsappNumber|unsavedChanges|sendStatusEmails|enableDeliverySheet/.test(key)) {
    return "admin.settings";
  }
  if (/orders|orderTime|destination|amountCollect|searchOrders|confirmed|toCollect|customer|phone|email|shippingAddress|cancel|amountInEgp|recordCash|confirmCollected|shipOrder|markShipped|courierName|trackingNumber|payment|timeline|callCount|deliveryFee|productsSubtotal|totalCashDue|deliveryAddress|itemsCount/.test(key)) {
    return "admin.orders";
  }
  if (/potionOwnLine|partnerBrand|selectPartner|choosePartner|addComponents|pickVariants|selectedLines|selectProduct|chooseVariant|qtyBundle|breakdown|derivedStock|bundleCount|regularPrice|effectivePrice|lineTotal|removeBundle/.test(key)) {
    return "admin.bundles";
  }
  if (/csv|slugSize|product|typeBrand|priceStock|visibility|newItem|lowStock|concentration|gender|fragrance|variant|addNewProduct|editProduct|bodyCareType|bestSeller|newArrival|featured|homepageGrid/.test(key)) {
    return "admin.products";
  }
  if (/newBrand|brandName|urlSlug|ownLine|storefrontPreview|failedBrands|brandLoadError/.test(key)) return "admin.brands";
  if (/newCategory|nameEnglish|categoryName/.test(key)) return "admin.categories";
  return "admin.shared";
}

const catalogRows = flatten(en);
const arabicCatalog = new Map(flatten(ar));
const groups = new Map();
for (const [key, value] of catalogRows) {
  const screen = screenFor(key);
  if (!groups.has(screen)) groups.set(screen, []);
  groups.get(screen).push([key, value, arabicCatalog.get(key) ?? ""]);
}

const inlineRows = [];
for (const file of [
  ...walk(path.join(root, "app")),
  ...walk(path.join(root, "components")),
  path.join(root, "lib/i18n-content.ts"),
  path.join(root, "lib/store-copy.ts"),
  path.join(root, "lib/email/copy.ts"),
]) {
  if (!fs.existsSync(file)) continue;
  const rel = path.relative(root, file).replaceAll("\\", "/");
  inlineRows.push(...extractInlinePairs(fs.readFileSync(file, "utf8"), rel));
}

const emailAr = getEmailCopy("ar");
const emailEn = getEmailCopy("en");
const sampleArgs = (fn) => Array.from({ length: fn.length }, (_, index) => `{value${index + 1}}`);
const emailRows = [];
for (const [key, source] of Object.entries(emailEn)) {
  const translation = emailAr[key];
  if (typeof source === "function" && typeof translation === "function") {
    emailRows.push([`email.${key}`, source(...sampleArgs(source)), translation(...sampleArgs(translation))]);
  } else if (typeof source === "string" && typeof translation === "string") {
    emailRows.push([`email.${key}`, source, translation]);
  }
}
for (const status of ["CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"]) {
  emailRows.push([`email.status.${status}`, getEmailStatus("en", status), getEmailStatus("ar", status)]);
}

const generatedAt = new Date().toISOString().slice(0, 10);
const sections = [
  "# Arabic storefront and admin review",
  "",
  `Generated from keyed catalogs and bilingual source pairs on ${generatedAt}. Each row is one English source and its matching Arabic string. Database-driven values (product, brand, category, settings, policy content) stay in the Phase 6 field inventory.`,
  "",
  "A native Arabic reader still needs to review this list. Terminology (العلامات التجارية, الدور, المالك / موظف, الحساب, POTION, السلة) must be confirmed by the owner.",
  "",
];

for (const [screen, rows] of groups) {
  sections.push(`### ${screen}`, "", table(rows), "");
}

sections.push("## Inline bilingual pairs", "", "Paired from the same expression (ternary, translation map, or `storeCopy` tuple). Object maps keep English keys with their own Arabic values.", "", table(inlineRows), "");
sections.push("## Email and WhatsApp copy", "", "The `email.*` keys are the shared source used by customer and owner email templates and the WhatsApp message builder.", "", table(emailRows), "");

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  fs.writeFileSync(review, `${sections.join("\n").replace(/\n+$/, "\n")}`, "utf8");
  console.log(
    `Updated ${path.relative(root, review)} with ${catalogRows.length} catalog rows, ${inlineRows.length} inline pairs, and ${emailRows.length} email/WhatsApp entries.`
  );
}
