# RTL audit defects

Branch: `fix/rtl-interface`. Evidence: pair screenshots in this folder, `capture-metrics.json`, `source-scan.json`. No product code was changed before this table.

Convention: each pair image is EN (left) | AR (right). Status starts as **open**. Commit column is filled when a fix lands.

STAFF admin matrix was **not** captured in Step 1 (no seeded STAFF credentials in env). OWNER was captured. Charts had no series data, so Recharts RTL is **unverified** from screenshots.

| id | screen | width | description | cause | severity | status | commit |
| --- | --- | --- | --- | --- | --- | --- | --- |
| D001 | store-wide (nav, home, catalog, product, brands, bundles, cart, checkout, about) | all | Arabic nav/eyebrows/buttons use `uppercase` + `tracking-*` (measured letter-spacing 1.04–2px on joined Arabic, e.g. المنتجات, العلامات التجارية, تصفية, المجموعة المميزة). Breaks letter joining. | Tailwind `uppercase tracking-[0.08em]` / `tracking-[0.2em]` / `tracking-wider` without `rtl:normal-case rtl:tracking-normal`. Theme `eyebrow` also sets letter-spacing. | high | open | |
| D002 | store-wide | all | Arabic UI type at 9–11px (hero eyebrows, badges, bundle cards, nav labels, cart lines). Below 12px floor. | `text-[9px]`, `text-[10px]`, `text-[11px]` with no Arabic minimum. | high | open | |
| D003 | html / all | all | Both locales use the same `font-sans` stack (Poppins first, Cairo later). Arabic does not switch family or line-height on `<html>`. `FONT_VARIABLES` is empty; no `font-display` / `adjustFontFallback` pairing. | `lib/fonts.ts` empty; `tailwind.config.ts` single stack; `globals.css` no `[dir=rtl]` metrics. | high | open | |
| D004 | codebase | n/a | Physical direction classes remain (`left-*`, `right-*`, `-mr-2`, `border-l-*`, `rounded-r-*`, `origin-left`, `space-x-2`, `bg-gradient-to-r/tr`, `text-right`/`justify-end` in places). Layout will not stay equivalent under `dir=rtl`. | No logical properties rule; scanner: 74 physical hits / 30 files (`source-scan.json`). | high | open | |
| D005 | store + admin | all | No `@radix-ui/react-direction` `DirectionProvider`. Dropdowns, select, dialog, sheet, slider inherit document dir only. Price slider is not marked dir-aware. | Missing provider wrap in store and admin layouts. | high | open | |
| D006 | toasts | all | Toasts always `position="top-right"` and Poppins in toast style. In Arabic they sit on the start edge and use the Latin font. | `ToastProvider` hard-coded `top-right`. | medium | open | |
| D007 | admin-login | 360–1440 | EN language control renders `???????` instead of العربية. | Corrupted string in `app/(admin)/login/page.tsx`. | high | open | |
| D008 | admin-login | all | Copyright line in Arabic becomes `.POTION. All rights reserved 2026 ©` (punctuation and year jump to the start). | Footer text is mixed Latin/digits without `<bdi dir="ltr">`. | high | open | |
| D009 | admin-login | all | Labels use `uppercase tracking-widest` on Arabic (البريد الإلكتروني, كلمة المرور). | Same as D001 on login labels. | medium | open | |
| D010 | admin-orders | 360, 390 | Page title, description and breadcrumbs stay English (`Orders`, `Dashboard > Orders`) while the rest of the shell is Arabic. Description wraps with a leading period: `.confirmation and process cash on delivery`. | `PageHeader` passed English literals; `ChevronRight` has no `rtl:rotate-180`; English sentence in RTL. | high | open | |
| D011 | admin-orders | 360 | Status filter chips overflow/clip (`Requires Confirmation` EN; AR chips cut off). Horizontal overflow of the chip row. | Non-wrapping flex row of pills; no `overflow-x` / wrap / logical padding. | high | open | |
| D012 | admin-orders, admin-dashboard | all | `PageHeader` breadcrumbs use unflipped `ChevronRight`. On AR 1440 the crumb order reads `Orders > Dashboard`. | `components/admin/PageHeader.tsx` physical chevron; breadcrumb array not reversed for RTL (flex does reverse visual order of items + unflipped chevron = wrong reading order). | high | open | |
| D013 | admin-dashboard | 1440 | Sidebar correctly moves to the end (right) in AR. Sign-out and top-bar exit arrows still point right. Nav icons sit on the visual right of labels (flex + RTL is OK) but directional arrows are not mirrored. | Lucide arrows without `rtl:rotate-180`. | medium | open | |
| D014 | admin-dashboard | 1440 | Admin nav uses **الماركات** and **حسابات الإدارة**. Charts empty — RTL axis not screenshot-proven. "ORDERS BY STATUS" uses `uppercase`. | Copy glossary; `DashboardCharts` uppercase heading; no data in DB for chart proof. | medium | open | |
| D015 | admin-product-form | 1440 | AR form still mostly English labels (`Product Name (English)`, `Step 1: Product Basics`, subtitle). Stepper order mirrors (Basics on the right) which is correct; Next chevron needs flip check. English helper text under title. | Incomplete admin i18n on `ProductForm` / steps. | medium | open | |
| D016 | admin-mobile-sidebar | 360, 390 | Bottom nav and More sheet mirror. Sheet title MORE uses uppercase tracking. AR uses الماركات. Close (X) on the left (end) is correct. | Tracking/uppercase; glossary. | low | open | |
| D017 | home, FeaturedBundles | 390, 1440 | English heading shows literal `&amp; Gift Sets`. About page shows `Our Story &amp; Philosophy`. | JSX text `{ "&amp; Gift Sets" }` instead of `&`. | medium | open | |
| D018 | about / contact | 390 | AR contact block still shows English “We'd Love To Hear From You”. Form labels mix AR/EN. | Hard-coded English in `AboutContent.tsx`. | high | open | |
| D019 | mobile-nav | 360, 390, 768 | Drawer correctly comes from `end`. Category arrows use `rtl:rotate-180`. Brands/bundles arrows do **not** (`ArrowRight` without rtl class) so they still point right in AR. Section eyebrow “SHOP CATEGORIES” stays English. “مجموعة بوتشن” / “عن بوتشن”. | Incomplete rtl rotate; hard-coded English eyebrow; brand name in Arabic letters. | high | open | |
| D020 | cart-drawer | 360, 390, 768 | Drawer opens from the end (correct). Close button uses `-mr-2`. Empty cart in this run (fixture did not hydrate). | Physical `-mr-2`; cart init used `potion-cart` shape — store key is `potion-cart` but persist middleware may need a longer wait. | medium | open | |
| D021 | product | 360, 390 | EN `scrollWidth` 470 > 390/360 (horizontal overflow). AR did not report the same overflow. | Product detail tabs kept their intrinsic combined width at narrow viewports. | high | fixed | `pending` |
| D022 | checkout | all | AR heading إتمام الطلب is correct; submit still **تأكيد الطلب** (`placeOrder`). Must be إرسال الطلب; never تأكيد for submit. Sticky bar `text-[10px] uppercase tracking-wider` on الإجمالي. | `messages/ar.json` `checkout.placeOrder`; tiny type + tracking. | high | open | |
| D023 | catalog | 390 | Card grid mirrors. Brand/type eyebrows 10px + uppercase tracking. Missing `nameAr` shows English product names (content, not layout). | D001/D002; empty Arabic catalog fields in DB. | medium | open | |
| D024 | brands / brand-page / home partner row | 390, 1440 | Mix of الماركات / العلامات التجارية / العلامات الشريكة / علامات بوتشن. House line “مجموعة بوتشن”. | Glossary not applied. | medium | open | |
| D025 | footer | all | Copyright `© 2026 POTION. جميع الحقوق محفوظة.` can reorder. “صُنع بـ [heart] في مصر” is OK visually. Footer columns reverse with dir (expected). Instagram/Facebook stay Latin (OK). | Mixed bidi in copyright; no `<bdi>`. | medium | open | |
| D026 | home hero | 1440 | Two-column hero mirrors (type on the right, art on the left). Art/logo not flipped (correct). Eyebrow + CTA use tracking/uppercase/tiny type. `origin-left` on CTA row. Decorative `-left/-right` blobs. | D001/D002; `origin-left`; physical absolute positions. | medium | open | |
| D027 | carousels (home best sellers, bundles, product thumbs) | 1440 | Item order visually reverses with flex RTL (first item on the right). Arrow controls: some have `rtl:rotate-180`, some do not. Scroll offset in RTL not measured in this pass. | Inconsistent chevron classes; no dir-aware `scrollLeft`. | medium | open | |
| D028 | product | 390 | Tabs read right-to-left (الشحن \| الملف العطري \| تفاصيل المنتج). Chevrons on breadcrumbs use `rtl:rotate-180` (OK). Fragrance notes still English. Volume chips order mirrors. `dir=ltr` on price/qty groups. | Missing AR product copy in DB; ltr islands OK if isolated. | low | open | |
| D029 | wishlist | 390 | EN empty state rendered; AR still skeleton (title bar + 4 tiles) at the same wait. Layout jump / late client hydrate. | `WishlistClient` waits on `loaded`; 500ms capture not enough in AR, or CLS on switch. | medium | open | |
| D030 | policy-* | 390 | `/policies/shipping|returns|privacy|terms` return 404 (unpublished). AR pair for shipping 390 failed to stitch (blank right panel). | Unpublished policies; capture should still pair the 404. | medium | open | |
| D031 | 404 product | 390 | Product 404 pair is equivalent (المنتج غير موجود). Global policy 404 EN-only in one capture. | `not-found` vs locale 404. | low | open | |
| D032 | checkout / cart / product | all | Prices `EGP 500` stay LTR (good). Phone placeholder `01xxxxxxxxx` LTR (good). Mixed “وفّر EGP 20 · 2%” and “2 عناصر” (wrong plural). | Need `<bdi>`/`LtrText` everywhere; ICU plural for count. | medium | open | |
| D033 | store + admin | all | Latin brand **بوتشن** in copy (nav about, brands hero “علامات بوتشن”, “عش مع بوتشن”). Must stay POTION. | Glossary. | high | open | |
| D034 | messages + UI | n/a | Cart mostly السلة (good). Bundles mix باقة / مجموعة. Role صلاحية. Users toasts المشرف. Activity actor المسؤول. | Glossary (Step 3). | medium | open | |
| D035 | admin API toasts | n/a | Many user-visible English toasts (settings saved, category created, upload failed, bulk action, …). | Step 5 remaining i18n. | high | open | |
| D036 | html first paint | n/a | Store sets `lang`/`dir` on `<html>` in the locale layout (good). Admin does too from cookie/profile (good). Login language button uses `justify-end` (physical). | Login control should use `justify-end` logical `justify-end` is CSS `end` in Tailwind v3.3+? Tailwind `justify-end` is physical end of flex which follows dir — OK. `flex justify-end` is fine. Residual: `left-1/4` glow. | low | open | |
| D037 | FilterSidebar / catalog | 768+ | Filter headings tracking + uppercase. Price range slider not given `dir`. | D001; Radix slider. | medium | open | |
| D038 | tables (admin users, orders, products) | 1440 | Column order mirrors with `dir` (actions on visual left = end). `space-x-2` on action cells does not reverse. `border-l-4` pending-row accent stays on the physical left. | `space-x-*` without `rtl:space-x-reverse`; physical border. | medium | open | |
| D039 | FragranceNotes, cart bundle breakdown, order success | all | `border-l-2` indent should be `border-s-2`. | Physical border. | medium | open | |
| D040 | AddedToBagModal, QuickShopModal, CartDrawer, FilterSidebar | all | Close buttons `-mr-2`. | Physical margin. | low | open | |
| D041 | OrderHeaderCard timeline | desktop | Timeline connector `absolute ... -left-1/2`. | Physical left. | medium | open | |
| D042 | marquee / gradients | home | `keyframes marquee` `translateX(-50%)`; `bg-gradient-to-*` physical. | Need `rtl:` keyframes or logical gradient. | medium | open | |
| D043 | capture gaps | n/a | STAFF screens not taken. Admin login originally only 1440 (later filled 360–1440). Store mobile-nav missed on first pass because cart drawer intercepted clicks (later filled). Chart RTL not proven. No live Arabic order yet. | Step 5. | high | open | |

## Screenshot index (pairs)

Storefront at 360, 390, 768, 1024, 1440: home, catalog, product, brands, brand-page, bundles, bundle (same as bundles — no `[slug]` route), cart, checkout, order-success, order-tracking, wishlist, about, contact (about form), policy-*, 404.

Overlays: cart-drawer 360/390/768, mobile-nav 360/390/768.

Admin OWNER: dashboard, orders, order-detail, products, product-form, bundles, brands, categories, shipping, messages, settings, users, activity, profile, login, mobile-sidebar (360/390).

## Systematic classes (fix everywhere, not only listed screens)

1. Disable tracking + uppercase in Arabic.
2. Locale fonts + line-height + min 12px + no clipping.
3. Logical CSS + lint.
4. Flip only directional icons.
5. Mirror transforms, drawers, gradients, shadows.
6. Admin shell already uses `border-e` / flex (not `ml-64`); still fix arrows, headers, tables.
7. DirectionProvider.
8. Carousel scroll.
9. Recharts (needs data or fixture).
10. Bidi isolation + Western digits.
11. Language switch keep URL (existing next-intl).
12. Forms dir.
13. Tables.
14. Overflow.
15. Toasts / overlays.
