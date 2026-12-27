import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const skipDir = new Set(["node_modules", ".git", ".next", "docs", "coverage", "email-previews"]);
const ext = new Set([".ts", ".tsx"]);

const patterns = [
  { id: "tiny-font", re: /(?:sm:|md:|lg:)?text-\[(?:8|9|10|11)px\]/g },
  { id: "tracking", re: /\btracking-(?:tighter|tight|normal|wide|wider|widest|\[[^\]]+\])/g },
  { id: "uppercase", re: /\buppercase\b/g },
];

function walk(dir, acc = []) {
  if (!fs.existsSync(dir)) return acc;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (skipDir.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, acc);
    else if (ext.has(path.extname(entry.name))) acc.push(full);
  }
  return acc;
}

const hits = [];
for (const base of ["app", "components"]) {
  for (const file of walk(path.join(root, base))) {
    const rel = path.relative(root, file).replaceAll("\\", "/");
    const lines = fs.readFileSync(file, "utf8").split(/\r?\n/);
    lines.forEach((line, i) => {
      if (line.includes("typography-allow:")) return;
      const trimmed = line.trim();
      if (trimmed.startsWith("*") || trimmed.startsWith("//") || trimmed.startsWith("/*")) return;
      for (const { id, re } of patterns) {
        re.lastIndex = 0;
        const found = line.match(re) || [];
        for (const token of found) {
          hits.push({ file: rel, line: i + 1, id, token });
        }
      }
    });
  }
}

if (hits.length) {
  console.error(
    `Raw typography utilities found (${hits.length}). Use typography tokens (text-eyebrow, text-badge, text-caption, text-heading-tight, text-nav-link) instead of raw text-[9|10|11px], tracking-*, or uppercase.`
  );
  for (const hit of hits.slice(0, 60)) {
    console.error(`  ${hit.file}:${hit.line} [${hit.id}] ${hit.token}`);
  }
  if (hits.length > 60) console.error(`  …and ${hits.length - 60} more`);
  process.exit(1);
}

console.log("Typography token check passed.");
