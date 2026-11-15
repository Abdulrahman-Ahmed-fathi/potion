const token = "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";
const headers = {
  Authorization: `Bearer ${token}`,
  Accept: "application/vnd.github.v3+json",
  "User-Agent": "Antigravity",
  "Content-Type": "application/json",
};

const prBody = `### Phase 1 — Foundation: Tokens, Typography, BrandLogo & Brand Identity Settings

#### 1. What Changed
- **Design Tokens & Palette:** Established the official POTION CSS variable system in \`app/globals.css\` and mapped them to semantic Tailwind tokens (\`primary\`, \`primary-hover\`, \`blush\`, \`canvas\`, \`surface\`, \`ink\`, \`muted\`, \`line\`, \`burgundy\`). Removed legacy colors and mapped legacy class aliases to prevent runtime regressions.
- **Typography:** Removed \`Cormorant_Garamond\` and \`Jost\`. Integrated self-hosted \`Poppins\` via \`next/font/google\` (subsets latin & latin-ext, weights 400, 500, 600, 700) as the universal font across both storefront and admin layouts. Configured fluid type scales (\`clamp\`) in Tailwind for headings, body, cards, and labels.
- **Database Migration:** Deployed additive migration \`20261115160000_brand_identity_settings\` adding \`logoLightUrl\`, \`logoWidth\`, \`logoHeight\`, and \`faviconUrl\` to \`SiteSettings\`. Backfilled database singleton record.
- **Assets & BrandLogo:** Ingested the official high-resolution POTION brand script logo (\`public/potion-logo.png\`), generated a high-contrast white monochrome version for dark backgrounds (\`public/potion-logo-light.png\`), and created the decorative ribbon bow ornament (\`public/potion-bow.svg\`).
- **BrandLogo Component (\`components/ui/BrandLogo.tsx\`):** Unified logo component with responsive sizing (40-44px mobile, 48-56px desktop), layout-shift prevention, dark-background adaptation (automatic white variant or light badge), and graceful wordmark fallback.
- **Admin Settings Brand Identity Card (\`app/(admin)/admin/settings/page.tsx\`):** Added dedicated card for primary logo, light logo, and favicon uploads with PNG/WebP/JPEG validation, 4MB cap, dimension extraction, and live previews (White Surface, Burgundy Footer, and Mobile Header).

#### 2. Migration
- **Migration Name:** \`20261115160000_brand_identity_settings\`
- **Deploy Command:** \`npx prisma migrate deploy\` (Executed & Verified)

#### 3. Verification & Results
- \`npx tsc --noEmit\`: 0 errors
- \`npm run lint\`: 0 warnings, 0 errors
- \`npm test\`: 16/16 tests passing (including new \`tests/brand-logo-and-settings.test.mjs\` testing schema validations & color contrast ratios)
- WCAG AA Contrast Ratios:
  - White on primary (#A82D49): 6.70:1 (Passes AAA Large / AA Normal)
  - White on burgundy (#5E1627): 12.96:1 (Passes AAA)
  - Ink on canvas (#2D2326 on #FAF8F5): 14.36:1 (Passes AAA)
  - Muted on canvas (#7A686D on #FAF8F5): 4.92:1 (Passes AA > 4.5:1)
  - Primary on canvas (#A82D49 on #FAF8F5): 6.32:1 (Passes AA)
`;

async function run() {
  console.log("Creating PR for feat/brand-phase-1-foundation -> main...");
  const prRes = await fetch("https://api.github.com/repos/Abdulrahman-Ahmed-fathi/potion/pulls", {
    method: "POST",
    headers,
    body: JSON.stringify({
      title: "Phase 1: Foundation — Design Tokens, Poppins Typography, BrandLogo & Brand Settings",
      head: "feat/brand-phase-1-foundation",
      base: "main",
      body: prBody,
    }),
  });

  const prData = await prRes.json();
  if (!prRes.ok) {
    console.error("Failed to create PR:", prData);
    process.exit(1);
  }

  console.log(`PR #${prData.number} created: ${prData.html_url}`);

  console.log(`Merging PR #${prData.number}...`);
  const mergeRes = await fetch(
    `https://api.github.com/repos/Abdulrahman-Ahmed-fathi/potion/pulls/${prData.number}/merge`,
    {
      method: "PUT",
      headers,
      body: JSON.stringify({
        commit_title: `Merge pull request #${prData.number} from feat/brand-phase-1-foundation`,
        merge_method: "merge",
      }),
    }
  );

  const mergeData = await mergeRes.json();
  if (!mergeRes.ok) {
    console.error("Failed to merge PR:", mergeData);
    process.exit(1);
  }

  console.log("Successfully merged:", mergeData);
}

run().catch(console.error);
