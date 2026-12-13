# Development data: missing Arabic copy

Read-only report generated 2026-12-11 from the configured database. The configured host is a remote Supabase pooler and carries no development/test marker; database writes were therefore not performed. No customer order was created. Only active storefront content is included.

## Products

| Product | Slug | Missing AR fields |
| --- | --- | --- |
| 9PM Eau de Parfum | 9pm-eau-de-parfum | nameAr, descriptionAr, notesAr, fragranceFamilyAr, topNotesAr, heartNotesAr, baseNotesAr |
| Noir Eau de Parfum (Copy) | noir-eau-de-parfum-copy-mwlfso8e | nameAr, descriptionAr, notesAr, fragranceFamilyAr, topNotesAr, heartNotesAr, baseNotesAr |
| Turathi Blue Eau de Parfum (Copy) | turathi-blue-eau-de-parfum-copy-mwlfsqe8 | nameAr, descriptionAr, notesAr, fragranceFamilyAr, topNotesAr, heartNotesAr, baseNotesAr |
| Noir Eau de Parfum | noir-eau-de-parfum | nameAr, descriptionAr, notesAr, fragranceFamilyAr, topNotesAr, heartNotesAr, baseNotesAr |
| body set | body-set | nameAr, descriptionAr |
| body set (Copy) | body-set-copy-mwlfnl5v | nameAr, descriptionAr |
|  Vanilla Glow Body Lotion | vanilla-glow-body-lotion | nameAr, descriptionAr, skinTypeAr, keyIngredientsAr, howToUseAr |
| Turathi Blue Eau de Parfum | turathi-blue-eau-de-parfum | nameAr, descriptionAr, notesAr, fragranceFamilyAr, topNotesAr, heartNotesAr, baseNotesAr |
| مجموعة الشعر  (Copy) | مجموعة-الشعر-copy-mwlfoc4s | nameAr, descriptionAr |
| 9PM Eau de Parfum (Copy) | 9pm-eau-de-parfum-copy-mwlfspq6 | nameAr, descriptionAr, notesAr, fragranceFamilyAr, topNotesAr, heartNotesAr, baseNotesAr |
| بخور | بخور | nameAr, descriptionAr, notesAr, fragranceFamilyAr, heartNotesAr, baseNotesAr |
| مجموعة الشعر  | مجموعة-الشعر | nameAr, descriptionAr |

## Brands

| Brand | Slug | Missing AR fields |
| --- | --- | --- |
| abraq | abraq | nameAr, descriptionAr |
| Assaf | assaf | nameAr, descriptionAr |
| POTION | potion | nameAr |
| dvsdvds | dvsdvds | nameAr |
| dvsdc | dvsdc | nameAr, descriptionAr |
| dvsdv | dvsdv | nameAr, descriptionAr |

## Categories

| Category | Slug | Missing AR fields |
| --- | --- | --- |
| Hear care | hear-care | nameAr |

## Store settings

| Setting | Status |
| --- | --- |
| storeNameAr | Missing AR |
| taglineAr | Missing AR |
| addressAr | Missing AR |
| aboutTextAr | Missing AR |
| heroTitleAr | Missing AR |
| heroSubtitleAr | Missing AR |
| heroPrimaryCtaTextAr | Missing AR |
| heroSecondaryCtaTextAr | Missing AR |
| trustStripItemsAr | Missing AR |
| brandStoryTitleAr | Missing AR |
| brandStoryTextAr | Missing AR |

## FAQ

The six storefront FAQ entries in components/store/FaqSection.tsx each include questionAr and answerAr; status: **Present**. FAQ content is source-managed rather than stored in a database model.

## Policies

Published policy pages found: 0. No policy is currently published, so there is no customer-facing policy content to inspect; /policies/shipping correctly returns 404 until publication.
