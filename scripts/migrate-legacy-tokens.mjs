import { readFileSync, writeFileSync } from "fs";
import { globSync } from "glob";
import path from "path";

const files = globSync("{components,app}/**/*.{tsx,ts}", {
  cwd: process.cwd(),
  ignore: ["**/node_modules/**", "**/.next/**"],
});

console.log(`Scanning ${files.length} files for legacy design tokens...`);

let modifiedCount = 0;

const replacements = [
  // Compound hover/active first
  [/\bhover:bg-brown-light\b/g, "hover:bg-primary-hover"],
  [/\bhover:text-brown-light\b/g, "hover:text-primary-hover"],
  [/\bhover:bg-brown\b/g, "hover:bg-primary"],
  [/\bhover:text-brown\b/g, "hover:text-primary"],
  [/\bhover:bg-gold\/90\b/g, "hover:bg-primary-hover"],
  [/\bhover:bg-gold\b/g, "hover:bg-primary-hover"],
  [/\bhover:text-gold\b/g, "hover:text-primary"],
  [/\bbg-brown-light\b/g, "bg-primary-hover"],
  [/\bbg-gold\/15\b/g, "bg-primary/10"],
  [/\bbg-gold\/10\b/g, "bg-primary/10"],
  [/\bbg-gold\/20\b/g, "bg-primary/15"],
  [/\btext-gold-dark\b/g, "text-primary"],
  [/\bborder-gold\/40\b/g, "border-line"],
  [/\bborder-gold\/50\b/g, "border-line"],
  [/\bborder-gold\b/g, "border-line"],
  // Core token replacements
  [/\bborder-cream-dark\b/g, "border-line"],
  [/\bborder-cream\b/g, "border-line"],
  [/\bbg-cream-dark\b/g, "bg-blush"],
  [/\bbg-cream\b/g, "bg-canvas"],
  [/\btext-cream\b/g, "text-white"],
  [/\bbg-brown\b/g, "bg-primary"],
  [/\btext-brown\b/g, "text-primary"],
  [/\bbg-gold\b/g, "bg-primary"],
  [/\btext-gold\b/g, "text-primary"],
  [/\bfont-display\b/g, "font-sans font-bold"],
  [/\bfont-serif\b/g, "font-sans"],
];

for (const file of files) {
  const original = readFileSync(file, "utf8");
  let content = original;

  for (const [pattern, replacement] of replacements) {
    content = content.replace(pattern, replacement);
  }

  // Deduplicate font-sans font-bold if already had font-bold
  content = content.replace(/font-sans font-bold font-bold/g, "font-sans font-bold");
  content = content.replace(/font-bold font-sans font-bold/g, "font-sans font-bold");

  if (content !== original) {
    writeFileSync(file, content, "utf8");
    modifiedCount++;
    console.log(`Updated tokens in: ${file}`);
  }
}

console.log(`\nMigration completed: ${modifiedCount} files updated.`);
