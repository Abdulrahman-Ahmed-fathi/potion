import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const EN_PATH = path.join(ROOT, "messages", "en.json");
const AR_PATH = path.join(ROOT, "messages", "ar.json");

function flattenKeys(obj, prefix = "") {
  const keys = new Map();
  for (const [k, v] of Object.entries(obj)) {
    const full = prefix ? `${prefix}.${k}` : k;
    if (v !== null && typeof v === "object" && !Array.isArray(v)) {
      for (const [subK, subV] of flattenKeys(v, full)) {
        keys.set(subK, subV);
      }
    } else {
      keys.set(full, v);
    }
  }
  return keys;
}

function walkTsx(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkTsx(full));
    else if (entry.name.endsWith(".tsx")) out.push(full);
  }
  return out;
}

const enMap = flattenKeys(JSON.parse(fs.readFileSync(EN_PATH, "utf8")));
const arMap = flattenKeys(JSON.parse(fs.readFileSync(AR_PATH, "utf8")));

const missingInAr = [...enMap.keys()].filter((k) => !arMap.has(k));
const missingInEn = [...arMap.keys()].filter((k) => !enMap.has(k));
const emptyEn = [...enMap.entries()].filter(([, v]) => String(v).trim() === "").map(([k]) => k);
const emptyAr = [...arMap.entries()].filter(([, v]) => String(v).trim() === "").map(([k]) => k);

// Detect likely hard-coded English sentences inside JSX (>Some multi-word text<)
const hardcodedStrings = [];
const hardcodedStorefrontStrings = [];
const jsxTextRe = />\s*([A-Z][a-zA-Z0-9,'’"?!.\-\s]{3,})\s*</g;

for (const file of [...walkTsx(path.join(ROOT, "app")), ...walkTsx(path.join(ROOT, "components"))]) {
  const rel = path.relative(ROOT, file).replace(/\\/g, "/");
  const lines = fs.readFileSync(file, "utf8").split(/\r?\n/);
  lines.forEach((line, idx) => {
    const trimmed = line.trim();
    if (trimmed.startsWith("//") || trimmed.startsWith("*")) return;
    let m;
    while ((m = jsxTextRe.exec(line)) !== null) {
      const text = m[1].trim();
      // TypeScript generic syntax and the language's endonym are not UI sentences.
      if (text === "Promise" && line.includes("Promise<void>")) continue;
      if (text === "English") continue;
      // Conditional language branches are already localized at the call site.
      if (/\b(ar|locale)\s*(?:===|\?|&&)/.test(line)) continue;
      // Third-party map attribution names are proper nouns and have no translation.
      if (text === "OpenStreetMap" || text === "CARTO") continue;
      // Ignore single-token brand name or pure punctuation
      if (text === "POTION" || !/[a-zA-Z]{2,}/.test(text)) continue;
      const item = { file: rel, line: idx + 1, text };
      hardcodedStrings.push(item);
      if (rel.startsWith("app/(store)/") || rel.startsWith("components/store/")) {
        hardcodedStorefrontStrings.push(item);
      }
    }
  });
}

// Detect inline locale ternaries choosing text (allowing layout/URL/key-selection ternaries)
const ALLOWED_TERNARY_VALUES = new Set([
  "rtl",
  "ltr",
  "ar",
  "en",
  "ar-EG",
  "en-EG",
  "ar-u-nu-latn",
  "en-US",
  "/",
  "/en",
  "-100%",
  "100%",
  "right",
  "left",
  "common.languageEnglish",
  "common.languageArabic",
]);

export function findInlineLocaleTernaries(rootDir = ROOT) {
  const hits = [];
  const ternaryRe = /\b(?:ar|isAr|isArabic|locale\s*===?\s*["']ar["']|locale\s*!==?\s*["']ar["'])\s*\?\s*(["'`])([^"'`]*)\1/g;
  for (const dir of [path.join(rootDir, "app"), path.join(rootDir, "components")]) {
    for (const file of walkTsx(dir)) {
      const rel = path.relative(rootDir, file).replace(/\\/g, "/");
      const lines = fs.readFileSync(file, "utf8").split(/\r?\n/);
      lines.forEach((line, idx) => {
        const trimmed = line.trim();
        if (trimmed.startsWith("//") || trimmed.startsWith("*")) return;
        ternaryRe.lastIndex = 0;
        let m;
        while ((m = ternaryRe.exec(line)) !== null) {
          const val = m[2].trim();
          if (ALLOWED_TERNARY_VALUES.has(val)) continue;
          if (/^\/(?:en\/)?[a-z0-9\-/${}.]+$/i.test(val)) continue;
          if (/^(?:text-|bg-|border-|flex|justify-|items-)/.test(val)) continue;
          hits.push({ file: rel, line: idx + 1, text: val.slice(0, 80) });
        }
      });
    }
  }
  return hits;
}

export function findHardcodedAttributes(rootDir = ROOT) {
  const hits = [];
  const attrRe = /\b(title|placeholder|aria-label|alt|aria-describedby|label)\s*=\s*"([^"]*[A-Za-z]{2,}[^"]*)"/g;
  const ALLOWED_ATTR_VALUES = new Set([
    "Instagram",
    "Facebook",
    "WhatsApp",
    "you@example.com",
    "ORD-20260101-0001-ABC",
    "POTION",
  ]);
  for (const dir of [path.join(rootDir, "app"), path.join(rootDir, "components")]) {
    for (const file of walkTsx(dir)) {
      const rel = path.relative(rootDir, file).replace(/\\/g, "/");
      const lines = fs.readFileSync(file, "utf8").split(/\r?\n/);
      lines.forEach((line, idx) => {
        const trimmed = line.trim();
        if (trimmed.startsWith("//") || trimmed.startsWith("*")) return;
        attrRe.lastIndex = 0;
        let m;
        while ((m = attrRe.exec(line)) !== null) {
          const attr = m[1];
          const val = m[2].trim();
          if (ALLOWED_ATTR_VALUES.has(val)) continue;
          if (val.startsWith("data:")) continue;
          hits.push({ file: rel, line: idx + 1, attr, text: val.slice(0, 80) });
        }
      });
    }
  }
  return hits;
}

function walkSourceFiles(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkSourceFiles(full));
    else if (entry.name.endsWith(".ts") || entry.name.endsWith(".tsx")) out.push(full);
  }
  return out;
}

export function scanBilingualDictionariesInSource(source, rel = "sample.ts") {
  const hits = [];
  const tupleRe = /\[\s*(["'`])([^"'`\n]*[A-Za-z]{2,}[^"'`\n]*)\1\s*,\s*(["'`])([^"'`\n]*[\u0600-\u06FF][^"'`\n]*)\3\s*\]/g;
  const tupleRevRe = /\[\s*(["'`])([^"'`\n]*[\u0600-\u06FF][^"'`\n]*)\1\s*,\s*(["'`])([^"'`\n]*[A-Za-z]{2,}[^"'`\n]*)\3\s*\]/g;
  const objPairRe = /\{\s*(?:en|english)\s*:\s*(["'`])([^"'`\n]+)\1\s*,\s*(?:ar|arabic)\s*:\s*(["'`])([^"'`\n]*[\u0600-\u06FF][^"'`\n]*)\3\s*\}/gi;
  const objPairRevRe = /\{\s*(?:ar|arabic)\s*:\s*(["'`])([^"'`\n]*[\u0600-\u06FF][^"'`\n]*)\1\s*,\s*(?:en|english)\s*:\s*(["'`])([^"'`\n]+)\3\s*\}/gi;

  const lines = source.split(/\r?\n/);
  lines.forEach((line, idx) => {
    const trimmed = line.trim();
    if (trimmed.startsWith("//") || trimmed.startsWith("*")) return;
    for (const re of [tupleRe, tupleRevRe, objPairRe, objPairRevRe]) {
      re.lastIndex = 0;
      let m;
      while ((m = re.exec(line)) !== null) {
        hits.push({ file: rel, line: idx + 1, text: m[0].slice(0, 80) });
      }
    }
  });
  return hits;
}

export function findBilingualDictionaries(rootDir = ROOT) {
  const hits = [];
  for (const dir of [path.join(rootDir, "app"), path.join(rootDir, "components"), path.join(rootDir, "lib")]) {
    for (const file of walkSourceFiles(dir)) {
      const rel = path.relative(rootDir, file).replace(/\\/g, "/");
      const content = fs.readFileSync(file, "utf8");
      hits.push(...scanBilingualDictionariesInSource(content, rel));
    }
  }
  return hits;
}

const inlineTernaries = findInlineLocaleTernaries(ROOT);
const hardcodedAttributes = findHardcodedAttributes(ROOT);
const bilingualDictionaries = findBilingualDictionaries(ROOT);

console.log("=== i18n Report ===");
console.log(`Total keys: en=${enMap.size}, ar=${arMap.size}`);
console.log(`Missing in ar.json: ${missingInAr.length}`);
console.log(`Missing in en.json: ${missingInEn.length}`);
console.log(`Empty values: en=${emptyEn.length}, ar=${emptyAr.length}`);
console.log(`Hard-coded Latin JSX strings in app/ & components/: ${hardcodedStrings.length}`);
console.log(`Hard-coded Latin JSX strings in storefront: ${hardcodedStorefrontStrings.length}`);
console.log(`Inline locale text ternaries in app/ & components/: ${inlineTernaries.length}`);
console.log(`Hard-coded English attributes in app/ & components/: ${hardcodedAttributes.length}`);
console.log(`Bilingual EN/AR dictionaries outside messages/: ${bilingualDictionaries.length}`);
for (const item of bilingualDictionaries) {
  console.log(`  ${item.file}:${item.line}: ${item.text}`);
}
for (const item of hardcodedAttributes) {
  console.log(`  ${item.file}:${item.line} [${item.attr}]: ${item.text}`);
}
for (const item of inlineTernaries) {
  console.log(`  ${item.file}:${item.line}: ${item.text}`);
}
for (const item of hardcodedStorefrontStrings) {
  console.log(`  ${item.file}:${item.line}: ${item.text}`);
}

if (missingInAr.length > 0) console.log("Missing in ar:", missingInAr);
if (missingInEn.length > 0) console.log("Missing in en:", missingInEn);
if (emptyEn.length > 0) console.log("Empty in en:", emptyEn);
if (emptyAr.length > 0) console.log("Empty in ar:", emptyAr);
