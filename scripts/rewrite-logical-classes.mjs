import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const skipDir = new Set(["node_modules", ".git", ".next", "docs", "coverage", "scripts"]);
const ext = new Set([".ts", ".tsx", ".css"]);

function walk(dir, acc = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (skipDir.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, acc);
    else if (ext.has(path.extname(entry.name))) acc.push(full);
  }
  return acc;
}

function rewrite(src) {
  const lines = src.split("\n");
  return lines
    .map((line) => {
      if (line.includes("rtl-allow:")) return line;
      let out = line;
      const reps = [
        [/rounded-tl-/g, "rounded-ss-"],
        [/rounded-tr-/g, "rounded-se-"],
        [/rounded-bl-/g, "rounded-es-"],
        [/rounded-br-/g, "rounded-ee-"],
        [/rounded-l-/g, "rounded-s-"],
        [/rounded-r-/g, "rounded-e-"],
        [/rounded-l\b/g, "rounded-s"],
        [/rounded-r\b/g, "rounded-e"],
        [/\bborder-l-/g, "border-s-"],
        [/\bborder-r-/g, "border-e-"],
        [/\bborder-l\b/g, "border-s"],
        [/\bborder-r\b/g, "border-e"],
        [/\btext-left\b/g, "text-start"],
        [/\btext-right\b/g, "text-end"],
        [/\bfloat-left\b/g, "float-start"],
        [/\bfloat-right\b/g, "float-end"],
        [/\borigin-left\b/g, "origin-start"],
        [/\borigin-right\b/g, "origin-end"],
        [/(?<![\w-])-ml-/g, "-ms-"],
        [/(?<![\w-])-mr-/g, "-me-"],
        [/(?<![\w-])ml-/g, "ms-"],
        [/(?<![\w-])mr-/g, "me-"],
        [/(?<![\w-])pl-/g, "ps-"],
        [/(?<![\w-])pr-/g, "pe-"],
        [/(?<![\w-])-left-/g, "-start-"],
        [/(?<![\w-])-right-/g, "-end-"],
        [/(?<![\w-])left-/g, "start-"],
        [/(?<![\w-])right-/g, "end-"],
      ];
      for (const [re, to] of reps) out = out.replace(re, to);
      if (/\bspace-x-/.test(out) && !out.includes("rtl:space-x-reverse") && !out.includes("space-x-reverse")) {
        out = out.replace(/\bspace-x-(\S+)/, "space-x-$1 rtl:space-x-reverse");
      }
      if (/\bdivide-x/.test(out) && !out.includes("rtl:divide-x-reverse")) {
        out = out.replace(/\bdivide-x(\S*)/, "divide-x$1 rtl:divide-x-reverse");
      }
      if (/\bbg-gradient-to-r\b/.test(out) && !out.includes("rtl:bg-gradient-to-l")) {
        out = out.replace(/\bbg-gradient-to-r\b/, "bg-gradient-to-r rtl:bg-gradient-to-l");
      }
      if (/\bbg-gradient-to-l\b/.test(out) && !out.includes("rtl:bg-gradient-to-r") && !out.includes("rtl:bg-gradient-to-l")) {
        out = out.replace(/\bbg-gradient-to-l\b/, "bg-gradient-to-l rtl:bg-gradient-to-r");
      }
      return out;
    })
    .join("\n");
}

let changed = 0;
for (const file of walk(root)) {
  const before = fs.readFileSync(file, "utf8");
  const after = rewrite(before);
  if (after !== before) {
    fs.writeFileSync(file, after);
    changed += 1;
    console.log(path.relative(root, file).replaceAll("\\", "/"));
  }
}
console.log(`updated ${changed} files`);
