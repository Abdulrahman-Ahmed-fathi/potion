const token = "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";
const headers = {
  Authorization: `Bearer ${token}`,
  Accept: "application/vnd.github.v3+json",
  "User-Agent": "Antigravity",
  "Content-Type": "application/json",
};

const prBody = `### Phase 4 — Dashboard & Touchpoints Redesign

#### 1. What Changed
- **Admin Sidebar & Topbar:**
  - Modernized sidebar with luxurious \`bg-burgundy\` (\`#5E1627\`), white text, and \`BrandLogo\` (\`variant="sidebar"\`).
  - Active navigation state updated to \`bg-blush/20 text-white\` with \`bg-primary\` indicator bar.
  - Live order and message badge counts updated to \`bg-primary text-white\`.
  - Admin topbar converted to \`bg-surface/90 border-line\` with \`text-ink\` typography, \`bg-primary\` notification pulse, and updated order number links.
  - Mobile bottom navigation bar and "More" action sheet updated with \`bg-burgundy\` and primary pill badges.
- **Admin Sign-in / Login Page:**
  - Integrated \`BrandLogo\` (\`size="lg"\`), replacing legacy wordmark and brown lock circles.
  - Modernized background with soft blush/canvas radial blurs (\`from-blush/40 via-canvas to-blush/60\`).
  - Form card styled with \`border-line bg-surface/90 shadow-luxury\`, primary focus rings, and primary action button.
- **Transactional & Contact Emails (\`lib/email.ts\`):**
  - Updated \`brandColors\` dictionary to the official POTION palette (primary \`#A82D49\`, burgundy \`#5E1627\`, blush \`#F8E5EA\`, line \`#E5C6CE\`, ink \`#2D2326\`, canvas \`#FAF8F5\`).
  - Modernized font stack to Poppins / sans-serif (replacing Georgia serif).
  - Clean order tables with blush header rows, primary BUNDLE badges, and primary action buttons.
- **Dynamic Metadata & Favicon:**
  - Added \`getStoreFavicon()\` cached helper in \`lib/site-settings.ts\`.
  - Connected \`app/layout.tsx\` to serve dynamic favicon from \`settings.faviconUrl\` with fallback to \`/potion-logo.png\`.
- **UI & Feedback Tokens:**
  - \`ToastProvider\`: Updated with surface background, line border (\`#E5C6CE\`), ink text, and primary icon themes.
  - \`button.tsx\`: Default variants updated to \`bg-primary hover:bg-primary-hover\`, outline with primary border/text, rounded-xl styling.
  - \`badge.tsx\`: Default variant updated to \`bg-primary text-white\`, secondary to blush/ink.
  - \`input.tsx\`: Modern rounded-xl border-line input with primary focus ring.
- **Error Boundaries & 404 Pages:**
  - Refactored \`app/error.tsx\`, \`app/global-error.tsx\`, \`app/not-found.tsx\`, \`app/(admin)/admin/error.tsx\`, \`app/(admin)/admin/brands/error.tsx\`, and storefront error pages to use the new POTION palette, Poppins typography, and primary buttons.

#### 2. Verification & Results
- \`npx tsc --noEmit\`: 0 errors
- \`npm run lint\`: 0 warnings, 0 errors
- \`npm test\`: 21/21 tests passing (including \`tests/dashboard-touchpoints.test.mjs\`)
`;

async function run() {
  console.log("Creating PR for feat/brand-phase-4-dashboard -> main...");
  const prRes = await fetch("https://api.github.com/repos/Abdulrahman-Ahmed-fathi/potion/pulls", {
    method: "POST",
    headers,
    body: JSON.stringify({
      title: "Phase 4: Dashboard & Touchpoints — Admin Sidebar/Topbar, BrandLogo, Login Page, Emails, Favicon, and UI Primitives",
      head: "feat/brand-phase-4-dashboard",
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
        commit_title: `Merge pull request #${prData.number} from feat/brand-phase-4-dashboard`,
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
