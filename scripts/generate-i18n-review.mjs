import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { getEmailCopy, getEmailStatus } from "../lib/email/copy.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const en = JSON.parse(fs.readFileSync(path.join(root, "messages/en.json"), "utf8"));
const ar = JSON.parse(fs.readFileSync(path.join(root, "messages/ar.json"), "utf8"));
const review = path.join(root, "docs/i18n-review.md");
const sections = ["## Phase 8–9 admin and communication review", ""]; 

function escapeCell(value) {
  return String(value).replaceAll("|", "\\|").replaceAll("\n", "<br>");
}

function flatten(value, prefix = "") {
  const entries = [];
  for (const [key, item] of Object.entries(value)) {
    const full = prefix ? `${prefix}.${key}` : key;
    if (item && typeof item === "object" && !Array.isArray(item)) entries.push(...flatten(item, full));
    else entries.push([full, item]);
  }
  return entries;
}

const adminRows = flatten(en.admin);
const arabicAdmin = new Map(flatten(ar.admin));
const groups = new Map();
const crudScreen = new Map([
  ["admin.crud.newBrand", "admin.brands"], ["admin.crud.brandNameEnglish", "admin.brands"],
  ["admin.crud.urlSlug", "admin.brands"], ["admin.crud.descriptionEnglish", "admin.brands"],
  ["admin.crud.ownLine", "admin.brands"], ["admin.crud.activeStatus", "admin.brands"],
  ["admin.crud.brandName", "admin.brands"], ["admin.crud.storefrontPreview", "admin.brands"],
  ["admin.crud.activeBrandsOrder", "admin.brands"], ["admin.crud.noActiveBrands", "admin.brands"],
  ["admin.crud.failedBrands", "admin.brands"], ["admin.crud.brandLoadError", "admin.brands"],
  ["admin.crud.newCategory", "admin.categories"], ["admin.crud.nameEnglish", "admin.categories"],
  ["admin.crud.categoryName", "admin.categories"], ["admin.crud.image", "admin.categories"],
  ["admin.crud.shippingTitle", "admin.shipping"], ["admin.crud.feeMissing", "admin.shipping"],
  ["admin.crud.allGovernorates", "admin.shipping"],
]);
function screenFor(key) {
  if (!key.startsWith("admin.crud.")) return key.split(".").slice(0, 2).join(".");
  if (crudScreen.has(key)) return crudScreen.get(key);
  if (/^(admin\.crud\.(shipping|fee|allGovernorates|noMatch))/.test(key)) return "admin.shipping";
  if (/^(admin\.crud\.(settings|visible|hero|primary|secondary|title|description|brandStory|lightSurface|footerBackground|identity|storeName|tagline|contact|whatsappNumber|unsavedChanges|sendStatusEmails|enableDeliverySheet|brandStorySection|burgundyFooter))/.test(key)) return "admin.settings";
  if (/^(admin\.crud\.(orders|orderTime|destination|amountCollect|searchOrders|confirmed|toCollect|customer|phone|email|shippingAddress|customerOrder|cancel|amountInEgp|recordCash|confirmCollected|shipOrder|markShipped|courierName|trackingNumber|payment|contact|timeline|callCount|deliveryFee|productsSubtotal|totalCashDue|deliveryAddress|itemsCount|deliveryNotes|deliverySheet|orderConfirmedPhone))/.test(key)) return "admin.orders";
  if (/^(admin\.crud\.(potionOwnLine|partnerBrand|selectPartner|choosePartner|addComponents|pickVariants|selectedLines|selectProduct|chooseVariant|noMatchingProducts|qtyBundle|breakdown|derivedStock|bundleCount|regularPrice|effectivePrice|lineTotal|removeBundle|singleBundlePrice|wholeBundlePrice|regularComponentTotal|componentTotalHelp|customerSavings|savePercent|lowerThanRegular|schedule))/.test(key)) return "admin.bundles";
  if (/^(admin\.crud\.(csv|noChanges|slugSize|product|typeBrand|priceStock|visibility|newItem|changed|unchanged|invalid|row|details|startsAt|endsAt|lowStock|concentration|gender|unisex|men|women|fragrance|topNotes|heartNotes|baseNotes|skinHair|ingredients|howToUse|recommendedImage|coverAlt|stock|whenEgypt|variant|change|reason|addNewProduct|editProduct|bodyCareType|bestSeller|newArrival|featured|homepageGrid|haircare|skincare|perfumes|other))/.test(key)) return "admin.products";
  return "admin.shared";
}
for (const [key, value] of adminRows) {
  const screen = screenFor(key);
  if (!groups.has(screen)) groups.set(screen, []);
  groups.get(screen).push([key, value, arabicAdmin.get(key)]);
}
for (const [screen, rows] of groups) {
  sections.push(`### ${screen}`, "", "| Key | English source | Arabic for review |", "| --- | --- | --- |");
  for (const [key, source, translation] of rows) sections.push(`| ${escapeCell(key)} | ${escapeCell(source)} | ${escapeCell(translation)} |`);
  sections.push("");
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
  emailRows.push([`email.status.${status}`, status[0] + status.slice(1).toLowerCase(), getEmailStatus("ar", status)]);
}
sections.push("### Email and WhatsApp copy", "", "The `email.*` keys are the shared source used by customer and owner email templates and the WhatsApp message builder.", "", "| Key | English source | Arabic for review |", "| --- | --- | --- |");
for (const [key, source, translation] of emailRows) sections.push(`| ${escapeCell(key)} | ${escapeCell(source)} | ${escapeCell(translation)} |`);
sections.push("");

const existing = fs.readFileSync(review, "utf8");
const marker = "## Phase 8–9 admin and communication review";
const prefix = existing.includes(marker) ? existing.slice(0, existing.indexOf(marker)).trimEnd() : existing.trimEnd();
fs.writeFileSync(review, `${prefix}\n\n${sections.join("\n")}`.replace(/\n+$/, "\n"), "utf8");
console.log(`Updated ${path.relative(root, review)} with ${adminRows.length} admin entries and ${emailRows.length} email/WhatsApp entries.`);
