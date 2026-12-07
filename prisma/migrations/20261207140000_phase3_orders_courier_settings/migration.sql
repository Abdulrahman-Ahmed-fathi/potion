-- Phase 3: Courier & tracking fields on Order, and email/delivery-sheet toggles on SiteSettings.

ALTER TABLE "Order"
  ADD COLUMN "courierName" TEXT,
  ADD COLUMN "trackingNumber" TEXT,
  ADD COLUMN "shippedAt" TIMESTAMP(3);

ALTER TABLE "SiteSettings"
  ADD COLUMN "sendStatusEmails" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN "enableDeliverySheet" BOOLEAN NOT NULL DEFAULT false;
