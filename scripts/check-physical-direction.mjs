import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const skipDir = new Set(["node_modules", ".git", ".next", "docs", "coverage", "email-previews"]);
const ext = new Set([".ts", ".tsx", ".css"]);

const patterns = [
  { id: "ml", re: /(?<![\w-])-?ml-(?:\[[^\]]+\]|[\w./]+)/g },
  { id: "mr", re: /(?<![\w-])-?mr-(?:\[[^\]]+\]|[\w./]+)/g },
  { id: "pl", re: /(?<![\w-])-?pl-(?:\[[^\]]+\]|[\w./]+)/g },
  { id: "pr", re: /(?<![\w-])-?pr-(?:\[[^\]]+\]|[\w./]+)/g },
  { id: "left", re: /(?<![\w-])-?left-(?:\[[^\]]+\]|[\w./]+)/g },
  { id: "right", re: /(?<![\w-])-?right-(?:\[[^\]]+\]|[\w./]+)/g },
  { id: "text-align", re: /\btext-(?:left|right)\b/g },
  { id: "border", re: /\bborder-[lr](?:-\[[^\]]+\]|-(?!ine\b)[\w./]+)?(?=[\s"'`]|$)/g },
  { id: "rounded", re: /\brounded-(?:tl|tr|bl|br|[lr])(?:-\[[^\]]+\]|-[\w./]+)?(?=[\s"'`]|$)/g },
  { id: "float", re: /\bfloat-(?:left|right)\b/g },
  { id: "space-x", re: /\bspace-x-(?:\[[^\]]+\]|[\w./]+)/g },
  { id: "divide-x", re: /\bdivide-x(?:-\S+)?/g },
  { id: "origin", re: /\borigin-(?:left|right)\b/g },
];

const ignoreExact = new Set([
  "border-line",
  "border-red",
  "border-green",
  "border-amber",
  "border-emerald",
  "border-white",
  "border-black",
  "border-primary",
  "border-ink",
  "border-muted",
  "border-blush",
  "border-burgundy",
  "rounded-lg",
  "rounded-xl",
  "rounded-2xl",
  "rounded-3xl",
  "rounded-full",
  "rounded-none",
  "rounded-md",
  "rounded-sm",
  "rounded-luxury",
]);

function walk(dir, acc = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (skipDir.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, acc);
    else if (ext.has(path.extname(entry.name))) acc.push(full);
  }
  return acc;
}

const hits = [];
for (const file of walk(root)) {
  const rel = path.relative(root, file).replaceAll("\\", "/");
  const lines = fs.readFileSync(file, "utf8").split(/\r?\n/);
  lines.forEach((line, i) => {
    if (line.includes("rtl-allow:")) return;
    if (rel.startsWith("scripts/")) return;
    const trimmed = line.trim();
    if (trimmed.startsWith("*") || trimmed.startsWith("//") || trimmed.startsWith("/*")) return;
    for (const { id, re } of patterns) {
      re.lastIndex = 0;
      const found = line.match(re) || [];
      for (const token of found) {
        if (ignoreExact.has(token) || token.startsWith("border-line")) continue;
        if (/^rounded-(?:lg|xl|2xl|3xl|full|none|md|sm|luxury)/.test(token)) continue;
        if (/^border-(?:line|red|green|amber|emerald|white|black|primary|ink|muted|blush|burgundy)/.test(token)) continue;
        if (id === "space-x" && line.includes("rtl:space-x-reverse")) continue;
        if (id === "divide-x" && line.includes("rtl:divide-x-reverse")) continue;
        hits.push({ file: rel, line: i + 1, token, snippet: line.trim().slice(0, 180) });
      }
    }
  });
}

const unique = [];
const seen = new Set();
for (const hit of hits) {
  const key = `${hit.file}:${hit.line}:${hit.token}`;
  if (seen.has(key)) continue;
  seen.add(key);
  unique.push(hit);
}

if (unique.length) {
  console.error(`Physical direction utilities found (${unique.length}). Use logical CSS (ms/me/ps/pe/start/end) or add // rtl-allow: <reason> on the line.`);
  for (const hit of unique.slice(0, 80)) {
    console.error(`  ${hit.file}:${hit.line}  ${hit.token}`);
  }
  if (unique.length > 80) console.error(`  …and ${unique.length - 80} more`);
  process.exit(1);
}

console.log("Physical direction check passed.");
