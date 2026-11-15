const token = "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";
const headers = {
  Authorization: `Bearer ${token}`,
  Accept: "application/vnd.github.v3+json",
  "User-Agent": "Antigravity",
  "Content-Type": "application/json",
};

const prBody = `### Phase 5 — Brand QA, Legacy Token Cleanup & Final Polish

#### 1. What Changed
- **Comprehensive Legacy Token Migration:**
  - Automated scan and safe migration of legacy tokens (\`bg-cream\`, \`text-brown\`, \`text-gold\`, \`bg-gold\`, \`border-cream-dark\`, \`font-display\`, \`font-serif\`) across 58 active component and route files in \`components/\` and \`app/\`.
  - Normalized all components to clean semantic tokens: \`primary\`, \`primary-hover\`, \`blush\`, \`canvas\`, \`surface\`, \`ink\`, \`muted\`, \`line\`, \`burgundy\`.
- **WCAG AA/AAA Contrast Verification:**
  - Verified critical text/background pairs: White on Primary (6.70:1, AA), White on Burgundy (12.96:1, AAA), Ink on Canvas (14.36:1, AAA), Muted on Canvas (4.92:1, AA), Primary on Canvas (6.32:1, AA).
- **Architecture & Architecture Report Update:**
  - Updated \`POTION_REDESIGN_FINAL_REPORT.md\` documenting all 12 Pull Requests across architecture and brand identity redesign.
  - Included design tokens table, WCAG contrast audit, before/after visual progressions, and 15-step manual verification test script.
- **Deliverable Package Rebuilt:**
  - Rebuilt clean git archive deliverable at \`potion-redesign.zip\` (2.1 MB) containing all production code, assets, and additive migrations.

#### 2. Verification & Results
- \`npx tsc --noEmit\`: 0 errors
- \`npm run lint\`: 0 warnings, 0 errors
- \`npm test\`: 21/21 tests passing (including \`tests/brand-qa-cleanup.test.mjs\`)
`;

async function run() {
  console.log("Creating PR for feat/brand-phase-5-qa -> main...");
  const prRes = await fetch("https://api.github.com/repos/Abdulrahman-Ahmed-fathi/potion/pulls", {
    method: "POST",
    headers,
    body: JSON.stringify({
      title: "Phase 5: Brand QA, Legacy Token Cleanup & Final Polish",
      head: "feat/brand-phase-5-qa",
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
        commit_title: `Merge pull request #${prData.number} from feat/brand-phase-5-qa`,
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
