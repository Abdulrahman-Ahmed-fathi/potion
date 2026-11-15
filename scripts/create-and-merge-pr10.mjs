import { execSync } from "child_process";

const GITHUB_TOKEN = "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";
const REPO = "Abdulrahman-Ahmed-fathi/potion";
const BASE = "main";
const HEAD = "feat/brand-phase-3-homepage";

async function req(path, method = "GET", body) {
  const r = await fetch(`https://api.github.com/repos/${REPO}${path}`, {
    method,
    headers: {
      Authorization: `token ${GITHUB_TOKEN}`,
      "Content-Type": "application/json",
      Accept: "application/vnd.github.v3+json",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await r.json();
  if (!r.ok) throw new Error(`GitHub API ${r.status}: ${JSON.stringify(json)}`);
  return json;
}

(async () => {
  console.log("Creating PR #10...");
  const pr = await req("/pulls", "POST", {
    title: "feat(brand): Phase 3 — Homepage redesign, SwipeRow, Special Offer removed",
    body: "Phase 3 of the POTION brand identity redesign.\n\n- Hero: new blush/primary tokens, Special Offer pill removed, useReducedMotion\n- SwipeRow: accessible CSS-snap horizontal carousel\n- PartnerBrandsSection: reference-matched layout with burgundy CTA card\n- FeaturedBundlesSection: blush bg, primary tokens\n- PotionLineSection: canvas bg, primary tokens\n- BestSellersSection: primary tokens\n- ProductCard: token refresh\n- Fetch limits: products 10, brands 5",
    head: HEAD,
    base: BASE,
  });
  console.log(`PR #${pr.number} created: ${pr.html_url}`);

  console.log("Merging PR...");
  await req(`/pulls/${pr.number}/merge`, "PUT", {
    merge_method: "squash",
    commit_title: `feat(brand): phase 3 homepage - hero redesign, SwipeRow, section limits, Special Offer removed`,
  });
  console.log("PR merged!");

  execSync("git checkout main && git pull origin main", { stdio: "inherit" });
  console.log("Done! main is up to date.");
})();
