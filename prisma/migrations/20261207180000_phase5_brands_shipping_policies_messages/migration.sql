-- Phase 5: Brand coverImageUrl, ShippingRate minDays/maxDays, SiteSettings ownerNotificationEmail, ContactMessage status, PolicyPage + RLS
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'MessageStatus') THEN
    CREATE TYPE "MessageStatus" AS ENUM ('NEW', 'REPLIED', 'ARCHIVED');
  END IF;
END $$;

ALTER TABLE "Brand" ADD COLUMN IF NOT EXISTS "coverImageUrl" TEXT;

ALTER TABLE "ShippingRate" ADD COLUMN IF NOT EXISTS "minDays" INTEGER;
ALTER TABLE "ShippingRate" ADD COLUMN IF NOT EXISTS "maxDays" INTEGER;

ALTER TABLE "SiteSettings" ADD COLUMN IF NOT EXISTS "ownerNotificationEmail" TEXT NOT NULL DEFAULT '';

ALTER TABLE "ContactMessage" ADD COLUMN IF NOT EXISTS "status" "MessageStatus" NOT NULL DEFAULT 'NEW';
CREATE INDEX IF NOT EXISTS "ContactMessage_status_createdAt_idx" ON "ContactMessage"("status", "createdAt");

CREATE TABLE IF NOT EXISTS "PolicyPage" (
  "slug" TEXT NOT NULL,
  "titleEn" TEXT NOT NULL,
  "titleAr" TEXT NOT NULL,
  "bodyEn" TEXT NOT NULL,
  "bodyAr" TEXT NOT NULL,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "PolicyPage_pkey" PRIMARY KEY ("slug")
);

ALTER TABLE "PolicyPage" ENABLE ROW LEVEL SECURITY;

INSERT INTO "PolicyPage" ("slug", "titleEn", "titleAr", "bodyEn", "bodyAr", "updatedAt")
VALUES
  (
    'shipping',
    'Shipping Policy',
    'سياسة الشحن',
    '## Draft Policy (Please Review)

- **Payment method:** Cash on delivery only across supported Egyptian governorates.
- **Shipping fees:** Calculated per governorate at checkout.
- **Estimated delivery:** Shown per governorate during checkout and in your order confirmation.',
    '## مسودة سياسة (يرجى المراجعة)

- **طريقة الدفع:** الدفع عند الاستلام فقط لجميع المحافظات المدعومة في مصر.
- **رسوم الشحن:** تُحتسب حسب المحافظة عند إتمام الطلب.
- **مدة التوصيل المتوقعة:** تظهر حسب المحافظة أثناء إتمام الطلب وفي رسالة التأكيد.',
    CURRENT_TIMESTAMP
  ),
  (
    'returns',
    'Returns & Exchanges Policy',
    'سياسة الاسترجاع والاستبدال',
    '## Draft Policy (Please Review)

- Opened fragrances and skincare items cannot be returned for hygiene reasons unless defective or damaged on arrival.
- Unopened items in original sealed packaging may be requested for return within 14 days of delivery.',
    '## مسودة سياسة (يرجى المراجعة)

- لا يمكن استرجاع العطور ومنتجات العناية المفتوحة لأسباب صحية إلا في حالة وجود عيب أو تلف عند الاستلام.
- يمكن طلب استرجاع المنتجات غير المفتوحة وفي غلافها الأصلي خلال 14 يومًا من الاستلام.',
    CURRENT_TIMESTAMP
  ),
  (
    'privacy',
    'Privacy Policy',
    'سياسة الخصوصية',
    '## Draft Policy (Please Review)

- We collect your name, phone number, email address, and delivery address solely to process and deliver your order.
- We do not sell or share personal information with third parties outside order fulfillment.',
    '## مسودة سياسة (يرجى المراجعة)

- نجمع الاسم ورقم الهاتف والبريد الإلكتروني وعنوان التوصيل فقط لتجهيز طلبك وتوصيله.
- لا نبيع أو نشارك بياناتك الشخصية مع أي أطراف خارجية إلا بالقدر اللازم لتوصيل الطلب.',
    CURRENT_TIMESTAMP
  ),
  (
    'terms',
    'Terms & Conditions',
    'الشروط والأحكام',
    '## Draft Policy (Please Review)

- All orders are confirmed by phone prior to dispatch.
- Prices are listed in Egyptian Pounds (EGP) and shipping fees are added per governorate.',
    '## مسودة سياسة (يرجى المراجعة)

- يتم تأكيد جميع الطلبات هاتفيًا قبل الشحن.
- الأسعار بالجنيه المصري وتُضاف رسوم الشحن حسب المحافظة.',
    CURRENT_TIMESTAMP
  )
ON CONFLICT ("slug") DO NOTHING;
