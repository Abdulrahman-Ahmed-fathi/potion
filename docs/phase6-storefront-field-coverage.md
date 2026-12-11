# Phase 6 storefront field coverage

The storefront uses `localized(record, field, locale)` for translatable values. If the requested language is empty, it falls back to the other language. Values marked “exempt” are identifiers, measurements, operational values, user-supplied contact data, or have a fixed localized label in the UI.

| Database model and fields shown | Arabic coverage |
| --- | --- |
| Product: `name`, `description`, `imageAlt` | `nameAr`, `descriptionAr`, `imageAltAr`; Arabic title, description, and image alt are used on product pages and cards. |
| Product: `notes`, `fragranceFamily`, `topNotes`, `heartNotes`, `baseNotes` | `notesAr`, `fragranceFamilyAr`, `topNotesAr`, `heartNotesAr`, `baseNotesAr`; all customer-facing fragrance copy uses these fields. |
| Product: `skinType`, `keyIngredients`, `howToUse` | `skinTypeAr`, `keyIngredientsAr`, `howToUseAr`. |
| Product: `gender`, `concentration` | Fixed enum translation through `localizeGender` and `localizeConcentration`; no translated database field is needed. |
| Product: `type`, `volume`, variant `size` | Exempt values with localized type/field labels; volume and variant sizes are seller-entered measurements. |
| Product: `slug`, `imageUrl`, `images`, prices, stock, flags, schedule, IDs, timestamps | Exempt URLs, amounts, inventory, publication controls, and internal values; slugs remain English by requirement. |
| Category: `name` | `nameAr`; the public product API includes both language values for card and quick-shop localization. |
| Brand: `name`, `description` | `nameAr`, `descriptionAr`; storefront brand cards and brand pages resolve the active locale. |
| Brand: `slug`, images, active/own flags, ordering, IDs, timestamps | Exempt URLs, routes, and operational fields. |
| ProductVariant: `size`, `price`, `stock` | Exempt seller-entered size and numeric purchase/inventory values; UI labels are localized in Phase 7. |
| BundleItem: quantity, ordering, relation IDs | Exempt numeric and internal values; included product names use each product’s `name` / `nameAr`. |
| OrderItem: `name`, `nameAr` (order snapshot) | Both language names are saved with the order line; Arabic checkout orders retain `nameAr` at order time. |
| SiteSettings: store name, tagline, address, about text, hero title/subtitle, hero CTA labels, trust strip, brand story | Corresponding `*Ar` fields are stored and used where the setting is displayed; contact phone/email and social URLs are exempt. |
| PolicyPage: title and body | `titleAr` and `bodyAr`; only published records are public. |
| ShippingRate: governorate | Stable English database key maps to an Arabic governorate label through `GOVERNORATE_NAMES_AR`; fee and delivery day values are exempt numeric data. |
| Order: customer name, email, phone, address, city, notes, locale, totals and status | User-provided values are displayed as entered; phone/email/order number are LTR data. Locale is retained, and UI status labels are localized in Phase 7. |

FAQ question and answer copy is maintained in English and Arabic in `components/store/FaqSection.tsx`. Product and category/brand APIs return bilingual records; client components select the active language. Quick shop follows the same path as product cards.
