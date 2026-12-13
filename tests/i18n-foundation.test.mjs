import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  formatI18nPrice,
  formatI18nNumber,
  formatI18nDateTime,
  formatI18nRelativeTime,
  getPluralCategory,
} from "../lib/i18n/format.ts";
import {
  getAdminAuthRedirect,
  isAdminOrLoginPath,
} from "../lib/middleware-helpers.ts";

const ROOT = process.cwd();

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

test("i18n messages: en.json and ar.json have identical key sets and no empty values", () => {
  const en = JSON.parse(fs.readFileSync(path.join(ROOT, "messages/en.json"), "utf8"));
  const ar = JSON.parse(fs.readFileSync(path.join(ROOT, "messages/ar.json"), "utf8"));
  const enMap = flattenKeys(en);
  const arMap = flattenKeys(ar);

  assert.deepEqual([...enMap.keys()].sort(), [...arMap.keys()].sort());

  for (const [k, v] of enMap) {
    assert.ok(typeof v === "string" && v.trim().length > 0, `Empty en key: ${k}`);
  }
  for (const [k, v] of arMap) {
    assert.ok(typeof v === "string" && v.trim().length > 0, `Empty ar key: ${k}`);
  }
});

test("i18n formatting: prices use EGP/ج.م with Western digits and no unnecessary fractions", () => {
  assert.equal(formatI18nPrice(450, "en"), "450 EGP");
  assert.equal(formatI18nPrice(450, "ar"), "450 ج.م");
  assert.equal(formatI18nPrice(1250.5, "en"), "1,250.50 EGP");
  assert.equal(formatI18nPrice(1250.5, "ar"), "1,250.50 ج.م");
  assert.equal(formatI18nNumber(1234, "ar"), "1,234");
});

test("i18n formatting: Egypt timezone dates and CLDR 6-form Arabic plurals", () => {
  const sample = new Date("2026-06-15T10:30:00Z");
  const enDt = formatI18nDateTime(sample, "en");
  const arDt = formatI18nDateTime(sample, "ar");
  assert.ok(enDt.length > 0 && arDt.length > 0);
  assert.ok(formatI18nRelativeTime(new Date(sample.getTime() - 7200_000), "en", sample).includes("2"));

  assert.equal(getPluralCategory(0, "ar"), "zero");
  assert.equal(getPluralCategory(1, "ar"), "one");
  assert.equal(getPluralCategory(2, "ar"), "two");
  assert.equal(getPluralCategory(5, "ar"), "few");
  assert.equal(getPluralCategory(15, "ar"), "many");
  assert.equal(getPluralCategory(100, "ar"), "other");
});

test("middleware: admin protection and locale routing config work together", () => {
  assert.deepEqual(isAdminOrLoginPath("/admin"), { isAdminRoute: true, isLoginPage: false });
  assert.deepEqual(isAdminOrLoginPath("/admin/orders"), { isAdminRoute: true, isLoginPage: false });
  assert.deepEqual(isAdminOrLoginPath("/login"), { isAdminRoute: false, isLoginPage: true });
  assert.deepEqual(isAdminOrLoginPath("/products"), { isAdminRoute: false, isLoginPage: false });

  assert.equal(getAdminAuthRedirect("/admin", false), "/login");
  assert.equal(getAdminAuthRedirect("/admin/orders", false), "/login");
  assert.equal(getAdminAuthRedirect("/admin", true), null);
  assert.equal(getAdminAuthRedirect("/login", true), "/admin");
  assert.equal(getAdminAuthRedirect("/login", false), null);

  const routingSrc = fs.readFileSync(path.join(ROOT, "i18n/routing.ts"), "utf8");
  assert.equal(routingSrc.includes('DEFAULT_LOCALE: AppLocale = "ar"'), true);
  assert.equal(routingSrc.includes('localePrefix: "as-needed"'), true);
});

test("RTL-safe styling: no unannotated physical directional Tailwind classes in app/ or components/", () => {
  const physicalRe =
    /(?<![a-zA-Z0-9-])(ml|mr|pl|pr|left|right)-[a-zA-Z0-9\[\]\.\/-]+|\btext-(left|right)\b/;

  function walk(dir) {
    const out = [];
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) out.push(...walk(p));
      else if (p.endsWith(".tsx") || p.endsWith(".ts")) out.push(p);
    }
    return out;
  }

  const violations = [];
  for (const file of [...walk(path.join(ROOT, "app")), ...walk(path.join(ROOT, "components"))]) {
    const rel = path.relative(ROOT, file).replace(/\\/g, "/");
    const lines = fs.readFileSync(file, "utf8").split(/\r?\n/);
    lines.forEach((line, idx) => {
      if (line.includes("rtl-allow") || (idx > 0 && lines[idx - 1].includes("rtl-allow"))) return;
      // Only check className strings or JSX attributes
      if (!line.includes("className") && !line.includes("cn(") && !line.includes("`")) return;
      const m = line.match(physicalRe);
      if (m) {
        violations.push(`${rel}:${idx + 1} (${m[0]})`);
      }
    });
  }

  assert.deepEqual(violations, [], `Unannotated physical directional classes found:\n${violations.join("\n")}`);
});
