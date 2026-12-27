import { z } from "zod";

export const PRODUCT_TYPES = [
  "PERFUME",
  "SKINCARE",
  "HAIRCARE",
  "BODYCARE",
  "BUNDLE",
  "OTHER",
] as const;

export type ProductType = (typeof PRODUCT_TYPES)[number];

export const productTypeSchema = z.enum(PRODUCT_TYPES);

export const brandSchema = z.object({
  name: z.string().min(2, "Name is required"),
  nameAr: z.string().optional().nullable().default(""),
  slug: z.string().min(2, "Slug is required"),
  logoUrl: z.string().optional().nullable().default(""),
  coverImageUrl: z.string().optional().nullable().default(""),
  description: z.string().optional().nullable().default(""),
  descriptionAr: z.string().optional().nullable().default(""),
  isOwn: z.boolean().default(false),
  isActive: z.boolean().default(true),
  sortOrder: z.coerce.number().int().default(0),
});

export const brandPatchSchema = brandSchema.partial();

export type BrandFormData = z.infer<typeof brandSchema>;

export const bundleItemInputSchema = z.object({
  variantId: z.string().min(1, "Variant is required"),
  quantity: z.coerce.number().int().min(1, "Quantity must be at least 1").default(1),
  sortOrder: z.coerce.number().int().default(0),
});

export type BundleItemInput = z.infer<typeof bundleItemInputSchema>;

export const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

export const checkoutSchema = z.object({
  firstName: z.string().min(2, "firstNameRequired"),
  lastName: z.string().min(2, "lastNameRequired"),
  email: z.string().email("invalidEmail"),
  phone: z
    .string()
    .regex(/^01\d{9}$/, "phoneDigits"),
  address: z.string().min(5, "addressRequired"),
  city: z.string().min(2, "cityRequired"),
  governorate: z.string().min(1, "governorateRequired"),
  notes: z.string().optional(),
});

const imagePathSchema = z
  .string()
  .min(1, "Image is required")
  .refine(
    (val) => val.startsWith("/") || /^https?:\/\//.test(val) || val.startsWith("data:"),
    "Upload an image or provide a valid URL"
  );

// Compare price: empty / null / NaN means "no compare price". It stays `null` or `undefined`.
const optionalPositivePrice = z.preprocess(
  (val) => {
    if (val === "" || val === undefined || val === null || (typeof val === "number" && isNaN(val))) {
      return undefined;
    }
    const num = Number(val);
    if (isNaN(num)) return undefined;
    return num;
  },
  z.union([z.null(), z.number().positive("Compare price must be positive")]).optional()
);

export const productVariantSchema = z.object({
  /** Existing variant id (edit only). Lets the server keep the same row when a size is renamed. */
  id: z.string().optional(),
  /**
   * Stock the admin saw when the edit form was opened (edit only). The server
   * applies `stock - initialStock` as a delta so orders placed while the form
   * was open are never overwritten.
   */
  initialStock: z.coerce.number().int().min(0).optional(),
  size: z.string().min(1, "Size is required"),
  price: z.coerce.number().positive("Price must be positive"),
  stock: z.coerce.number().int().min(0),
  isDefault: z.boolean().default(false),
});

/** Sizes must be unique within a product (case/space-insensitive). */
const variantsSchema = z
  .array(productVariantSchema)
  .min(1, "Add at least one size")
  .superRefine((variants, ctx) => {
    const seen = new Set<string>();
    variants.forEach((variant, index) => {
      const key = variant.size.trim().toLowerCase();
      if (seen.has(key)) {
        ctx.addIssue({
          code: "custom",
          message: `Duplicate size "${variant.size.trim()}"`,
          path: [index, "size"],
        });
      }
      seen.add(key);
    });
  });

/** Fields shared by create and update. None of them carry a default. */
const productShape = {
  name: z.string().min(2, "Name is required"),
  nameAr: z.string().max(180).optional().nullable(),
  slug: z.string().min(2, "Slug is required"),
  description: z.string().min(10, "Description is required"),
  descriptionAr: z.string().optional().nullable(),
  comparePrice: optionalPositivePrice,
  imageUrl: imagePathSchema,
  imageAlt: z.string().max(180).optional().nullable(),
  imageAltAr: z.string().max(180).optional().nullable(),
  lowStockThreshold: z.coerce.number().int().min(0).max(10000).optional(),
  startsAt: z.string().datetime({ offset: true }).optional().nullable().or(z.literal("")),
  endsAt: z.string().datetime({ offset: true }).optional().nullable().or(z.literal("")),
  type: productTypeSchema.optional(),
  brandId: z.string().optional().nullable(),
  gender: z.enum(["Unisex", "Men", "Women"]).optional().nullable(),
  categoryId: z.string().optional().nullable(),
  concentration: z.string().optional().nullable(),
  fragranceFamily: z.string().optional().nullable(),
  fragranceFamilyAr: z.string().optional().nullable(),
  topNotes: z.string().optional().nullable(),
  topNotesAr: z.string().optional().nullable(),
  heartNotes: z.string().optional().nullable(),
  heartNotesAr: z.string().optional().nullable(),
  baseNotes: z.string().optional().nullable(),
  baseNotesAr: z.string().optional().nullable(),
  skinType: z.string().optional().nullable(),
  skinTypeAr: z.string().optional().nullable(),
  keyIngredients: z.string().optional().nullable(),
  keyIngredientsAr: z.string().optional().nullable(),
  howToUse: z.string().optional().nullable(),
  howToUseAr: z.string().optional().nullable(),
  notesAr: z.string().optional().nullable(),
  bundleItems: z.array(bundleItemInputSchema).optional(),
  notes: z
    .object({
      top: z.array(z.string()),
      heart: z.array(z.string()),
      base: z.array(z.string()),
    })
    .optional()
    .nullable(),
};

/** Create / form schema: omitted flags and gallery fall back to their defaults. */
const productCoreSchema = z.object({
  ...productShape,
  images: z.array(imagePathSchema).max(12).default([]),
  isFeatured: z.boolean().default(false),
  isBestSeller: z.boolean().default(false),
  isNew: z.boolean().default(false),
  isActive: z.boolean().default(false),
});

/**
 * Update (PATCH) schema. Deliberately has NO defaults: in zod 4 a `.default()`
 * inside `.partial()` is still applied, so a body like `{ isActive: false }`
 * would silently reset `isFeatured`, `isBestSeller`, `isNew` and `images`.
 * Here an omitted field stays `undefined` and the route leaves it untouched.
 */
export const productPatchSchema = z
  .object({
    ...productShape,
    images: z.array(imagePathSchema).max(12),
    isFeatured: z.boolean(),
    isBestSeller: z.boolean(),
    isNew: z.boolean(),
    isActive: z.boolean(),
    variants: variantsSchema,
  })
  .partial();

export const categorySchema = z.object({
  name: z.string().min(2, "Name is required"),
  nameAr: z.string().optional().nullable().default(""),
  slug: z.string().min(2, "Slug is required"),
  imageUrl: z.string().optional().default(""),
});

/** Category update schema: no defaults, so an omitted `imageUrl` is left unchanged. */
export const categoryPatchSchema = z
  .object({
    name: z.string().min(2, "Name is required"),
    nameAr: z.string().nullable(),
    slug: z.string().min(2, "Slug is required"),
    imageUrl: z.string(),
  })
  .partial();

export const settingsSchema = z.object({
  storeName: z.string().min(1),
  storeNameAr: z.string().optional().nullable().default(""),
  tagline: z.string(),
  taglineAr: z.string().optional().nullable().default(""),
  phone: z.string(),
  email: z.string().email().or(z.literal("")),
  address: z.string(),
  addressAr: z.string().optional().nullable().default(""),
  instagram: z.string(),
  facebook: z.string(),
  whatsapp: z.string(),
  aboutText: z.string(),
  aboutTextAr: z.string().optional().nullable().default(""),
  heroTitle: z.string(),
  heroTitleAr: z.string().optional().nullable().default(""),
  heroSubtitle: z.string(),
  heroSubtitleAr: z.string().optional().nullable().default(""),
  heroImageUrl: z.string(),
  logoUrl: z.string().default(""),
  logoLightUrl: z.string().nullable().optional(),
  logoWidth: z.number().int().positive().nullable().optional(),
  logoHeight: z.number().int().positive().nullable().optional(),
  faviconUrl: z.string().nullable().optional(),
  heroPrimaryCtaText: z.string().default("Shop Products"),
  heroPrimaryCtaTextAr: z.string().optional().nullable().default(""),
  heroPrimaryCtaLink: z.string().default("/products"),
  heroSecondaryCtaText: z.string().default("View Bundles"),
  heroSecondaryCtaTextAr: z.string().optional().nullable().default(""),
  heroSecondaryCtaLink: z.string().default("/bundles"),
  trustStripItems: z.array(
    z.object({
      title: z.string().min(1),
      description: z.string(),
    })
  ).default([]),
  trustStripItemsAr: z.array(
    z.object({
      title: z.string().min(1),
      description: z.string(),
    })
  ).optional().nullable().default([]),
  homepageSections: z.array(z.string()).default([]),
  featuredBundleIds: z.array(z.string()).default([]),
  featuredCategoryIds: z.array(z.string()).default([]),
  featuredBrandIds: z.array(z.string()).default([]),
  brandStoryTitle: z.string().default("The POTION Story"),
  brandStoryTitleAr: z.string().optional().nullable().default(""),
  brandStoryText: z.string().default(""),
  brandStoryTextAr: z.string().optional().nullable().default(""),
  aboutHeroImageUrl: z.string().default(""),
  aboutGalleryImages: z.array(z.string()).max(6).default([]),
  sendStatusEmails: z.boolean().default(true),
  enableDeliverySheet: z.boolean().default(false),
  ownerNotificationEmail: z.string().email().or(z.literal("")).default(""),
  showAboutGallerySection: z.boolean().default(true),
  showMapSection: z.boolean().default(true),
  showWhatsAppButton: z.boolean().default(true),
  mapLocations: z.array(
    z.object({
      id: z.string(),
      name: z.string().min(1, "Name is required"),
      address: z.string().min(1, "Address is required"),
      lat: z.coerce.number(),
      lng: z.coerce.number(),
    })
  ).default([]),
});

export const contactSchema = z.object({
  name: z.string().min(2, "nameRequired"),
  email: z.string().email("invalidEmail"),
  message: z.string().min(10, "messageMin"),
});

export const orderItemSchema = z.object({
  productId: z.string(),
  variantId: z.string(),
  quantity: z.number().int().min(1),
});

export const createOrderSchema = z.object({
  firstName: z.string().min(2, "firstNameRequired"),
  lastName: z.string().min(2, "lastNameRequired"),
  email: z.string().email("invalidEmail"),
  phone: z.string().regex(/^01\d{9}$/, "phoneDigits"),
  address: z.string().min(5, "addressRequired"),
  city: z.string().min(2, "cityRequired"),
  governorate: z.string().min(1, "governorateRequired"),
  notes: z.string().optional(),
  // The fee the customer saw at checkout (null = "confirmed after order").
  // The server recomputes it and rejects the order if it changed meanwhile.
  expectedShippingFee: z.number().finite().min(0).nullable().optional(),
  // Sent by the checkout page; lets the server recognise a retried request.
  idempotencyKey: z
    .string()
    .regex(/^[A-Za-z0-9_-]{16,64}$/)
    .optional(),
  items: z.array(orderItemSchema).min(1),
  locale: z.enum(["ar", "en"]).optional(),
});

export const ORDER_STATUSES = [
  "PENDING",
  "CONFIRMED",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const EGYPTIAN_GOVERNORATES = [
  "Cairo",
  "Giza",
  "Alexandria",
  "Qalyubia",
  "Port Said",
  "Suez",
  "Luxor",
  "Aswan",
  "Asyut",
  "Beheira",
  "Beni Suef",
  "Dakahlia",
  "Damietta",
  "Faiyum",
  "Gharbia",
  "Ismailia",
  "Kafr El Sheikh",
  "Matrouh",
  "Minya",
  "Monufia",
  "New Valley",
  "North Sinai",
  "Qena",
  "Red Sea",
  "Sharqia",
  "Sohag",
  "South Sinai",
] as const;
export const productFormSchema = productCoreSchema;
export const productSchema = productCoreSchema.extend({
  variants: variantsSchema,
});
export type CheckoutFormData = z.infer<typeof checkoutSchema>;
export type ProductFormData = z.infer<typeof productSchema>;
export type SettingsFormData = z.infer<typeof settingsSchema>;
export const shippingRatesSchema = z.object({
  rates: z
    .array(
      z
        .object({
          governorate: z.enum(EGYPTIAN_GOVERNORATES as unknown as [string, ...string[]]),
          // null = no rate configured (row removed; fee confirmed manually per order)
          fee: z.number().finite().min(0).max(100000).nullable(),
          minDays: z.number().int().min(1).max(60).nullable().optional(),
          maxDays: z.number().int().min(1).max(60).nullable().optional(),
          isActive: z.boolean(),
        })
        .superRefine((rate, ctx) => {
          if (
            rate.minDays !== null &&
            rate.minDays !== undefined &&
            rate.maxDays !== null &&
            rate.maxDays !== undefined &&
            rate.minDays > rate.maxDays
          ) {
            ctx.addIssue({
              code: "custom",
              message: `Min days (${rate.minDays}) cannot exceed max days (${rate.maxDays}) for ${rate.governorate}`,
              path: ["minDays"],
            });
          }
        })
    )
    .min(1)
    .max(EGYPTIAN_GOVERNORATES.length),
});

export const policyPageUpdateSchema = z.object({
  slug: z.enum(["shipping", "returns", "privacy", "terms"]),
  titleEn: z.string().min(2, "English title is required").max(160),
  titleAr: z.string().min(2, "Arabic title is required").max(160),
  bodyEn: z.string().min(10, "English body is required").max(20000),
  bodyAr: z.string().min(10, "Arabic body is required").max(20000),
  isPublished: z.boolean().optional(),
});
