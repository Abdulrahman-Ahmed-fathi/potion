import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const skipDir = new Set(["node_modules", ".git", ".next", "docs", "coverage"]);
const ext = new Set([".ts", ".tsx", ".css", ".mjs", ".js"]);
const physical =
  /\b(?:-?(?:ml|mr|pl|pr)-(?:\[[^\]]+\]|[\w./]+)|(?:left|right)-(?:\[[^\]]+\]|[\w./]+)|text-(?:left|right)|border-(?:l|r)(?:-\S+)?|rounded-(?:l|r|tl|tr|bl|br)(?:-\S+)?|float-(?:left|right)|space-x-(?:\[[^\]]+\]|[\w./]+)|divide-x(?:-\S+)?|origin-(?:left|right)|bg-gradient-to-(?:l|r|tl|tr|bl|br)|from-(?:left|right)|to-(?:left|right)|scroll-(?:m|p)(?:l|r)-\S+|inset-(?:l|r)-\S+)\b/g;
const ignoreToken = /^(border-line|border-red|border-green|border-amber|border-emerald|border-white|border-black|border-primary|border-ink|border-muted|border-blush|border-burgundy|rounded-lg|rounded-xl|rounded-2xl|rounded-3xl|rounded-full|rounded-none|rounded-md|rounded-sm|rounded-luxury)$/;

function walk(dir, acc = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (skipDir.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, acc);
    else if (ext.has(path.extname(entry.name))) acc.push(full);
  }
  return acc;
}

const files = walk(root);
const hits = [];
for (const file of files) {
  const rel = path.relative(root, file).replaceAll("\\", "/");
  if (rel.startsWith("scripts/perf/") || rel.includes(".d.ts")) continue;
  const lines = fs.readFileSync(file, "utf8").split(/\r?\n/);
  lines.forEach((line, i) => {
    if (line.includes("rtl-allow:")) return;
    const matches = line.match(physical) || [];
    const filtered = [...new Set(matches)].filter((m) => !ignoreToken.test(m) && !m.startsWith("border-line"));
    if (!filtered.length) return;
    hits.push({ file: rel, line: i + 1, classes: filtered, snippet: line.trim().slice(0, 220) });
  });
}

const tracking = [];
const tinyType = [];
const uppercase = [];
for (const file of files) {
  const rel = path.relative(root, file).replaceAll("\\", "/");
  const lines = fs.readFileSync(file, "utf8").split(/\r?\n/);
  lines.forEach((line, i) => {
    if (/\btracking-(?:\[|[a-z])/.test(line) && !line.includes("rtl:tracking-normal")) {
      tracking.push({ file: rel, line: i + 1, snippet: line.trim().slice(0, 220) });
    }
    if (/\btext-\[(?:9|10|11)px\]/.test(line) && !line.includes("rtl:text-xs")) {
      tinyType.push({ file: rel, line: i + 1, snippet: line.trim().slice(0, 220) });
    }
    if (/\buppercase\b/.test(line) && !line.includes("rtl:normal-case")) {
      uppercase.push({ file: rel, line: i + 1, snippet: line.trim().slice(0, 220) });
    }
  });
}

const out = { physical: hits, tracking, tinyType, uppercase };
fs.writeFileSync(path.join(root, "docs/rtl-audit/source-scan.json"), JSON.stringify(out, null, 2));
console.log(
  JSON.stringify({
    physical: hits.length,
    tracking: tracking.length,
    tinyType: tinyType.length,
    uppercase: uppercase.length,
    filesWithPhysical: new Set(hits.map((h) => h.file)).size,
  })
);
