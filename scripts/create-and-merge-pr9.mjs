const token = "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";
const headers = {
  Authorization: `Bearer ${token}`,
  Accept: "application/vnd.github.v3+json",
  "User-Agent": "Antigravity",
  "Content-Type": "application/json",
};

const prBody = `### Phase 2 — Navigation and Footer Redesign

#### 1. What Changed
- **Header & Logo Integration:**
  - Integrated \`BrandLogo\` into the desktop and mobile header with responsive height (~40-44px mobile, 48-52px desktop) and aspect ratio preservation.
  - Adjusted \`<main>\` sticky padding in \`app/(store)/layout.tsx\` (\`pt-[68px] md:pt-[84px]\`) so content is never obscured.
  - Re-styled header with clean \`bg-canvas/90\` sticky backdrop and line borders.
- **Brands Mega Menu (Matches Template Reference Layout):**
  - Full-width panel layout with \`bg-surface\`, line border, and shadow.
  - Left area: Uppercase eyebrow \`OUR BRANDS — N+ AND COUNTING\`, responsive grid of up to 12 brand tiles (\`bg-canvas\` rounded tiles with centered brand logo or Poppins 600 wordmark, POTION house line pinned first).
  - Right area: Luxury call-to-action card in burgundy with atelier headline and white pill button \`ALL BRANDS\` with circular arrow icon linking to \`/brands\`.
  - Dropdown behavior: 120ms hover delay open, 200ms delay close, keyboard operable (Enter, Space, ArrowDown, Escape), outside click dismissal, aria-expanded/aria-controls.
- **Products Mega Menu:**
  - 4 type-specific columns (Perfumes, Skincare, Haircare, Body Care) populated dynamically from database categories.
  - Right featured card highlighting Curated Value Bundles with quick action links.
- **Label Polish:**
  - Removed "Save" badge/word next to Bundles across both desktop navigation and mobile drawer navigation.
- **Mobile Navigation Drawer:**
  - Restyled with \`BrandLogo\`, large accessible tap targets (>= 44px), type categories, brand directory links, and sticky bottom Wishlist / Cart buttons.
- **Footer Redesign:**
  - Luxurious burgundy background (\`#5E1627\`), high-contrast light text, and white \`BrandLogo\`.
  - Top strip in dark burgundy (\`#4D1120\`) with Cash on Delivery note and authentic craftsmanship promise.
  - Clean columns for Products, Brands, Customer Care, WhatsApp link, and copyright notice.

#### 2. Verification & Results
- \`npx tsc --noEmit\`: 0 errors
- \`npm run lint\`: 0 warnings, 0 errors
- \`npm test\`: 19/19 tests passing (including \`tests/navigation-footer.test.mjs\`)
`;

async function run() {
  console.log("Creating PR for feat/brand-phase-2-navigation-footer -> main...");
  const prRes = await fetch("https://api.github.com/repos/Abdulrahman-Ahmed-fathi/potion/pulls", {
    method: "POST",
    headers,
    body: JSON.stringify({
      title: "Phase 2: Navigation & Footer — Brands & Products Mega Menus, BrandLogo, Removed Save Badge, and Burgundy Footer",
      head: "feat/brand-phase-2-navigation-footer",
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
        commit_title: `Merge pull request #${prData.number} from feat/brand-phase-2-navigation-footer`,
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
