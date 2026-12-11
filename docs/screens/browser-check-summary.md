# Production storefront browser matrix

Built app: `next start`; Chromium and axe-core WCAG 2.1 A/AA rules. Screenshots are captured at 390 px for both locales. Results aggregate five viewport runs per screen and locale; the CSV contains all individual records.

| Screen | Locale | Widths | Status at every width | HTML lang / dir | Horizontal overflow | Console errors | axe violations |
|---|---|---|---|---|---:|---:|---:|
| home | ar | 360, 390, 768, 1024, 1440 | 200 | `ar` / `rtl` | 0/5 | 0/5 | 0/5 |
| home | en | 360, 390, 768, 1024, 1440 | 200 | `en` / `ltr` | 0/5 | 0/5 | 0/5 |
| catalog-filtered | ar | 360, 390, 768, 1024, 1440 | 200 | `ar` / `rtl` | 0/5 | 0/5 | 0/5 |
| catalog-filtered | en | 360, 390, 768, 1024, 1440 | 200 | `en` / `ltr` | 0/5 | 0/5 | 0/5 |
| product | ar | 360, 390, 768, 1024, 1440 | 200 | `ar` / `rtl` | 0/5 | 0/5 | 0/5 |
| product | en | 360, 390, 768, 1024, 1440 | 200 | `en` / `ltr` | 0/5 | 0/5 | 0/5 |
| bundles | ar | 360, 390, 768, 1024, 1440 | 200 | `ar` / `rtl` | 0/5 | 0/5 | 0/5 |
| bundles | en | 360, 390, 768, 1024, 1440 | 200 | `en` / `ltr` | 0/5 | 0/5 | 0/5 |
| brands | ar | 360, 390, 768, 1024, 1440 | 200 | `ar` / `rtl` | 0/5 | 0/5 | 0/5 |
| brands | en | 360, 390, 768, 1024, 1440 | 200 | `en` / `ltr` | 0/5 | 0/5 | 0/5 |
| brand-page | ar | 360, 390, 768, 1024, 1440 | 200 | `ar` / `rtl` | 0/5 | 0/5 | 0/5 |
| brand-page | en | 360, 390, 768, 1024, 1440 | 200 | `en` / `ltr` | 0/5 | 0/5 | 0/5 |
| search | ar | 360, 390, 768, 1024, 1440 | 200 | `ar` / `rtl` | 0/5 | 0/5 | 0/5 |
| search | en | 360, 390, 768, 1024, 1440 | 200 | `en` / `ltr` | 0/5 | 0/5 | 0/5 |
| cart | ar | 360, 390, 768, 1024, 1440 | 200 | `ar` / `rtl` | 0/5 | 0/5 | 0/5 |
| cart | en | 360, 390, 768, 1024, 1440 | 200 | `en` / `ltr` | 0/5 | 0/5 | 0/5 |
| wishlist | ar | 360, 390, 768, 1024, 1440 | 200 | `ar` / `rtl` | 0/5 | 0/5 | 0/5 |
| wishlist | en | 360, 390, 768, 1024, 1440 | 200 | `en` / `ltr` | 0/5 | 0/5 | 0/5 |
| checkout | ar | 360, 390, 768, 1024, 1440 | 200 | `ar` / `rtl` | 0/5 | 0/5 | 0/5 |
| checkout | en | 360, 390, 768, 1024, 1440 | 200 | `en` / `ltr` | 0/5 | 0/5 | 0/5 |
| success | ar | 360, 390, 768, 1024, 1440 | 200 | `ar` / `rtl` | 0/5 | 0/5 | 0/5 |
| success | en | 360, 390, 768, 1024, 1440 | 200 | `en` / `ltr` | 0/5 | 0/5 | 0/5 |
| tracking | ar | 360, 390, 768, 1024, 1440 | 200 | `ar` / `rtl` | 0/5 | 0/5 | 0/5 |
| tracking | en | 360, 390, 768, 1024, 1440 | 200 | `en` / `ltr` | 0/5 | 0/5 | 0/5 |
| about | ar | 360, 390, 768, 1024, 1440 | 200 | `ar` / `rtl` | 0/5 | 0/5 | 0/5 |
| about | en | 360, 390, 768, 1024, 1440 | 200 | `en` / `ltr` | 0/5 | 0/5 | 0/5 |
| policy-unpublished | ar | 360, 390, 768, 1024, 1440 | 404 | `ar` / `rtl` | 0/5 | 0/5 | 0/5 |
| policy-unpublished | en | 360, 390, 768, 1024, 1440 | 404 | `en` / `ltr` | 0/5 | 0/5 | 0/5 |
| not-found | ar | 360, 390, 768, 1024, 1440 | 404 | `ar` / `rtl` | 0/5 | 0/5 | 0/5 |
| not-found | en | 360, 390, 768, 1024, 1440 | 404 | `en` / `ltr` | 0/5 | 0/5 | 0/5 |

Expected 404 responses: unpublished policy (`/policies/shipping`) and nonexistent product (`/products/phase7-nonexistent-slug`), in both locales and all widths.

## Mobile menu edge check

| Locale | Trigger edge | Open panel edge | Result |
|---|---|---|---|
| ar | left | left | pass |
| en | right | right | pass |

## Screenshots

30 production screenshots: one per screen and locale at 390 px (`ar-<screen>-390.png`, `en-<screen>-390.png`).
