# RTL fixes and Phase 8–10 continuation

Date: 2026-12-13 (Africa/Cairo)
Branch: `fix/rtl-interface`

Steps 1 and 2 were already committed on this branch before this continuation:

- `060a60e` — EN/AR audit screenshots and initial defect table.
- `51bfe6e` — direction-aware storefront and admin layout fixes.

Continuation commits:

- `b7a7c1c` — terminology, glossary wording, and Western digit consistency.
- `58fc5e6` — regenerated review and source pairing regression test.
- `630006a` — localized admin client feedback and upload validation.
- `f29e118` — converted the remaining Arabic percentage digits in the trust strip.
- Step 6 CI hook for the physical-direction rule is included with this report commit.
- `pending` — responsive product detail tabs fix D021, with no overflow at all five widths in either locale.
- `pending` — added the client boundary required by the admin product stock history panel.

## Step 3 — Arabic terminology and digits

Applied the glossary to the message catalog and nearby storefront copy:

- Brand name remains `POTION` in Latin letters.
- Partner brands use `العلامات التجارية` across store and admin copy.
- Cart uses `السلة`; bundle terminology uses `الباقات` where it means purchasable bundles.
- Checkout submit copy is `إرسال الطلب`; phone confirmation remains a later order status.
- Admin role labels use `الدور`, `المالك`, and `موظف`.
- Replaced Arabic-Indic percentage and phone-validation digits with Western digits. Checkout still normalizes Arabic-Indic input into Western digits before phone validation.
- Added translated admin feedback strings and stable upload validation codes.

Catalog keys updated for the glossary include `store.nav.brands`, `store.nav.searchPlaceholder`, `admin.nav.brands`, `admin.profile.role`, `admin.users.addUser`, `admin.users.owner`, `admin.users.role`, `admin.users.createdToast`, `admin.users.updatedToast`, `admin.activity.actor`, `admin.crud.brandName`, `admin.crud.newBrand`, `admin.crud.brandNameEnglish`, `admin.crud.storefrontPreview`, `admin.crud.noActiveBrands`, `admin.crud.allBrands`, `admin.crud.typeBrand`, `admin.crud.failedBrands`, `admin.crud.partnerBrand`, `admin.crud.partnerBrandHelp`, `admin.crud.selectPartner`, `admin.crud.choosePartner`, and `admin.crud.brandLoadError`.

The catalog and source copy still require owner or native Arabic review before launch.

## Step 4 — generated review

Regenerated [i18n-review.md](../i18n-review.md) from keyed English/Arabic catalogs and bilingual source pairs. The generator now handles quoted object keys, pairs each catalog row from the same key, corrects English labels for product type maps, and includes governorates from `lib/i18n-content.ts`. It now emits 618 catalog rows, 678 inline pairs, and 58 email/WhatsApp entries.

The regression test checks catalog source alignment and the affected Breadcrumbs, FilterSidebar, ShopByTypeSection, OrderTimeline, Port Said, and Beni Suef mappings.

## Step 5 — current verification state

- Admin toast localization and upload validation messages were added in the client; server routes still contain user-visible English error strings and do not yet consistently return stable error codes. Step 5.1 remains partial.
- Authenticated OWNER screenshots were captured in both locales at five widths; `admin-browser-check.json` records 150 route/viewport checks. lang/dir were correct, overflow and console errors were zero, and the product edit screen rendered after a client-boundary fix. Axe reports violations across 90 route/viewport checks (button names, links, color contrast, select names, labels and scrollable regions); these remain unresolved. STAFF checks remain unavailable because no STAFF credentials are documented.
- No test order was written, no email was sent, and no WhatsApp message was sent. The configured database is remote; although migrate status was read successfully, this continuation did not verify a safe test mailbox or exercise the order/product/email cleanup flow.
- The PR is not created. `git push` did not complete in this environment; the owner needs to push `fix/rtl-interface` before opening the [PR creation link](https://github.com/Abdulrahman-Ahmed-fathi/potion/pull/new/fix/rtl-interface).

## Step 6 — current verification state

- The physical-direction check passes and is part of `npm run lint` and CI.
- Existing unit coverage exercises Western-digit locale formatting and Arabic CLDR plural categories. The new review test covers catalog source pairing.
- The requested full Playwright regression matrix and separate visual baselines are not present. Storefront capture scripts and admin JSON metrics provide partial browser evidence, not a clean axe pass.

## Commands and results

- `npm test` — 134 passed, 0 failed.
- `npm run lint` — passed; one existing missing dependency warning remains in `components/admin/settings/SettingsPoliciesTab.tsx`.
- `tsc --noEmit` — passed.
- `npm run build` — passed; 91 static pages generated. Build emitted existing `jose` Edge Runtime and outdated Browserslist warnings.
- `prisma migrate status` — 23 migrations found; schema up to date.
- `node scripts/check-rls.mjs` — 17 public tables checked; all have RLS enabled.

Completion is not claimed. The defect table in `defects.md` remains the audit record; unresolved visual, admin, server-error, live-flow, and native-language items must be closed with evidence before launch.
