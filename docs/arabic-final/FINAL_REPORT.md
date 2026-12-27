# POTION — Arabic (RTL) Integration Final Report

- **Repository**: `https://github.com/Abdulrahman-Ahmed-fathi/potion` (public)
- **Merged PRs on `main`**:
  - PR #14 (`872f16e`): `fix/arabic-final` — Initial Arabic (RTL) integration (Items 1–8)
  - PR #15 (`12c5719`): `fix/arabic-followup` — Follow-up Arabic migration, public API error codes, glossary enforcement, DB cleanup, and verification
- **Current `main` HEAD at verification**: `12c5719`

---

## 1. Phase 1 (`fix/arabic-final`, PR #14)

| Item | Commit | Summary | Evidence |
| :--- | :--- | :--- | :--- |
| 1. Direction-aware arrows & pagers | `a3b6638` | Added `components/ui/DirectionalArrow.tsx` (`rtl:-scale-x-100` + mirrored hover); removed `isRTL ? ArrowRight : ArrowLeft` and `rtl:rotate-180` across 12 components/pages. | `node scripts/test-directional-carousels.mjs` passed in EN & AR; `docs/arabic-final/before/` & `after/`. |
| 2. Remove inline locale ternaries | `2f72c73` | Replaced 541 inline locale ternaries in `app/` and `components/` with `useTranslations` / `getTranslations` in `messages/en.json` and `messages/ar.json` (ICU plurals + owner glossary). | `tests/i18n-ternaries.test.mjs`, `npm run lint`, `npm test`, `npm run build` (91/91 static pages). |
| 3. Admin English leftovers | `1faa422` | Translated `title`, `placeholder`, `aria-label`, `alt`, `label`, dialogs, and empty states across admin and store UI; extended `findHardcodedAttributes` in `scripts/i18n-report.mjs`. | `tests/i18n-ternaries.test.mjs` (`0` hardcoded attributes). |
| 4. Admin API error codes | `e140c73` | Converted 31 `app/api/admin/**` route files plus `lib/admin-auth.ts`, `lib/admin-users.ts`, and `lib/bundle.ts` to `UPPER_SNAKE_CASE` error codes with 103 `admin.apiErrors.*` keys. | `tests/admin-api-error-codes.test.mjs` passed. |
| 5. Typography tokens (replace CSS hacks) | `effac0a` | Removed global `html[dir="rtl"]` and `[class*="text-[10px]"]` overrides from `app/globals.css`; introduced `.text-eyebrow`, `.text-badge`, `.text-caption`, `.text-heading-tight`, `.text-nav-link` across 65 files. | `node scripts/check-typography-tokens.mjs` passed (`npm run lint`). |
| 6. Language switch & options | `8daa105` | Native-script options (`العربية`, `English`) in storefront and admin profile; `LanguageSwitcher` preserves query string and `window.scrollY` without breaking SSG. | `node scripts/test-language-switch.mjs` passed (`cls: 0.00295`, scroll & cart & query preserved). |
| 7. Arabic content completeness | `c7e1419` | Added `"Missing AR"` badges to `BrandsClient.tsx` and `CategoriesClient.tsx`; added `scripts/export-missing-ar-content.mjs`, `scripts/import-missing-ar-content.mjs`, `lib/missing-ar-csv.mjs`, and `tests/missing-ar-csv.test.mjs`. | `docs/arabic-final/missing-ar-content.csv` exported without machine translation. |
| 8. Verification matrix & baselines | `08e3264` | Fixed admin/store `axe-core` contrast & ARIA labels; updated all `docs/arabic-final/after/` screenshots; ran 310-check matrix & live DB proofs. | `verify-matrix.mjs` (`310/310` checks, `0` failures), `live-db-proofs.mjs`. |

---

## 2. Follow-Up (`fix/arabic-followup`, PR #15)

| Item | Commit | Summary | Evidence |
| :--- | :--- | :--- | :--- |
| 1. Migrate `lib/store-copy.ts` | `866dafa` | Moved all `COPY` and `VALIDATION_ERRORS_AR` entries into `messages/en.json` and `messages/ar.json` (`store.copy`, `store.validationErrors`), updated all 16 callers, and deleted `lib/store-copy.ts`. Extended `scripts/i18n-report.mjs` with `findBilingualDictionaries`. | `node scripts/i18n-report.mjs` (`0` bilingual dictionaries), `tests/i18n-ternaries.test.mjs` (sample failure verified). |
| 2. Public API & Zod error codes | `5c27b7c` | Converted `orders`, `orders/lookup`, `orders/receipt`, `cart/validate`, `products`, `products/[slug]`, `products/featured`, `search`, `contact`, and `lib/email/sender.ts` to `UPPER_SNAKE_CASE` error codes (`store.apiErrors.*`); converted public Zod schemas in `lib/validations.ts` to keys; updated `CheckoutClient`, `OrderStatusClient`, `AboutContent`, and `lib/cart-sync.ts`. | `tests/public-api-error-codes.test.mjs` passed. |
| 3. Arabic glossary enforcement | `a9a55c6` | Replaced `"تأكيد الطلب مرة أخرى"` with `"إرسال الطلب مرة أخرى"` in `store.validationErrors.{shippingFeeChanged,serverBusy}` and `store.apiErrors.{SHIPPING_FEE_CHANGED,SERVER_BUSY}`; kept `"تأكيد"` exclusively for phone-confirmation status. | `tests/i18n-ternaries.test.mjs` glossary test passed. |
| 4. Dev DB test cleanup & CSV | `abaf8c3` | Remapped 6 historical `OrderItem` rows to original products, deleted 6 test/copy products (`cmwlfnl5z0008rwtnslduqdja`, `cmwlfso8g000orwtnfef0arqu`, `cmwlfsqea000vrwtn4w9a1f5l`, `cmwlfspq8000srwtn004jhmcx`, `cmwlfoc4w000irwtnt3biyr4c`, `cmxj64qar001f26zctsqkb7hz`) and 3 test brands (`cmwlgxv23000014mh96z38h4k`, `cmwlgy5g4000114mh1jtlmul4`, `cmwlgyfcx000214mhob0vhekw`). | Regenerated `docs/arabic-final/missing-ar-content.csv` with **48** entries (`category: 1`, `brand: 5`, `product: 36`, `setting: 6`). |
| 5. Final matrix & error-path proofs | `3aa8b0b` | Fixed bestseller badge contrast (`ProductDetailClient.tsx`); ran `verify-matrix.mjs` (`310/310` checks, `0` failures), `live-db-proofs.mjs`, and `test-arabic-error-paths.mjs` (all 5 Arabic error paths). | `verify-matrix.mjs`: `310/310` passed; `test-arabic-error-paths.mjs`: all 5 API + `/checkout` UI Arabic error paths passed. |

---

## 3. Re-Verification on `main` (`12c5719`)

- `npx tsc --noEmit`: **0 errors**
- `npm run lint` (`next lint`, `check-physical-direction.mjs`, `check-typography-tokens.mjs`): **0 warnings / 0 errors**
- `npm test`: **144/144 passed**, 0 failed, 0 skipped
- `node scripts/i18n-report.mjs`: **1458** keys in `en.json` and `ar.json` (`0` missing, `0` empty, `0` hardcoded JSX strings, `0` inline locale ternaries, `0` hardcoded English attributes, `0` bilingual dictionaries outside `messages/`)
- `npx prisma migrate status`: **23 migrations**, database schema up to date
- `node scripts/check-rls.mjs`: **17/17** tables in `public` schema have RLS enabled
- `npm run build` (verified on `3aa8b0b` prior to fast-forward merge `12c5719`): **91/91** static pages generated

---

## 4. Deleted Test Data IDs (Dev Database)

- **Test products deleted (Item 4)**: `cmwlfnl5z0008rwtnslduqdja`, `cmwlfso8g000orwtnfef0arqu`, `cmwlfsqea000vrwtn4w9a1f5l`, `cmwlfspq8000srwtn004jhmcx`, `cmwlfoc4w000irwtnt3biyr4c`, `cmxj64qar001f26zctsqkb7hz`
- **Test brands deleted (Item 4)**: `cmwlgxv23000014mh96z38h4k`, `cmwlgy5g4000114mh1jtlmul4`, `cmwlgyfcx000214mhob0vhekw`
- **Live Arabic order proof rows deleted**:
  - `orders`: `cmy63qai0000611a4p3i326dw`, `cmy63rvhh000k11a45pt7r4j1`, `cmy65krz00005loxo8atdlbif`
  - `orderItems`: `cmy63qai0000811a45ojcruxl`, `cmy63rvhi000m11a4hb08jauc`, `cmy65krz00007loxo4l8g1c2j`
  - `orderEvents`: `cmy63qb2t000a11a44p090ix3`, `cmy63qfpt000e11a4rupkkprc`, `cmy63rw25000o11a4zlwfhuxq`, `cmy63rzqw000s11a4np5xb47a`, `cmy65ksj10009loxocmyqpkya`, `cmy65kwdq000dloxoy5yw1ztt`
  - `stockEvents`: `cmy63qb6z000c11a4xtdxe7k5`, `cmy63rw6a000q11a4txdnuccm`, `cmy65ksn8000bloxoqv8ms7kl`
- **Temporary `STAFF` matrix users deleted**: `cmy63skv40000wp6om1chqy4l`, `cmy644tsq0000yy102cn5ssui`, `cmy64ew120000164yvz005j3b`, `cmy65ls2j0000v8dkix497k5a`, `cmy664ii50000ism9e23gg4q6`
- **Temporary `RateLimit` keys deleted**: `order:127.0.0.1`, `order-attempt:127.0.0.1`
