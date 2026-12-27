import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();

function walkTs(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkTs(full));
    else if (entry.name.endsWith(".ts")) out.push(full);
  }
  return out;
}

test("every app/api/admin/** route returns stable UPPER_SNAKE_CASE error codes (no English sentences)", () => {
  const files = [
    ...walkTs(path.join(ROOT, "app/api/admin")),
    path.join(ROOT, "lib/admin-auth.ts"),
    path.join(ROOT, "lib/admin-users.ts"),
    path.join(ROOT, "lib/products-csv.ts"),
  ];
  const en = JSON.parse(fs.readFileSync(path.join(ROOT, "messages/en.json"), "utf8"));
  const ar = JSON.parse(fs.readFileSync(path.join(ROOT, "messages/ar.json"), "utf8"));
  const enCodes = en.admin?.apiErrors || {};
  const arCodes = ar.admin?.apiErrors || {};

  const nonCodeErrors = [];
  const usedCodes = new Set();

  // Match `error: ...` in JSON responses
  const errorPropRe = /\berror\s*:\s*([^,\n}]+)/g;

  for (const file of files) {
    const rel = path.relative(ROOT, file).replace(/\\/g, "/");
    const content = fs.readFileSync(file, "utf8");
    const lines = content.split(/\r?\n/);

    lines.forEach((line, idx) => {
      const trimmed = line.trim();
      if (trimmed.startsWith("//") || trimmed.startsWith("*")) return;
      errorPropRe.lastIndex = 0;
      let m;
      while ((m = errorPropRe.exec(line)) !== null) {
        const rhs = m[1].trim();
        // Ignore type annotations like `error?: unknown;`
        if (rhs === "unknown" || rhs === "string") continue;
        // Allow `validation.error` or `error.message` when it's a known code-returning helper
        if (rhs === "validation.error" || rhs === "preview.error" || rhs === "error.message") continue;
        const strMatch = /^"([A-Z0-9_]+)"$/.exec(rhs);
        if (strMatch) {
          usedCodes.add(strMatch[1]);
        } else {
          nonCodeErrors.push(`${rel}:${idx + 1}: error: ${rhs}`);
        }
      }
    });
  }

  assert.equal(
    nonCodeErrors.length,
    0,
    `Found non-code error responses in admin routes:\n${nonCodeErrors.join("\n")}`
  );

  // Every code in en.apiErrors must exist in ar.apiErrors and vice versa
  const enKeys = Object.keys(enCodes).sort();
  const arKeys = Object.keys(arCodes).sort();
  assert.deepEqual(enKeys, arKeys, "admin.apiErrors keys must match between en.json and ar.json");

  for (const code of usedCodes) {
    assert.ok(enCodes[code], `Missing EN translation for admin API error code: ${code}`);
    assert.ok(arCodes[code], `Missing AR translation for admin API error code: ${code}`);
  }
});
