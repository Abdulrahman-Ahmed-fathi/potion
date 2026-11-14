-- Migration: remove_offers
-- Drops the Offer table and removes showOffersSection from SiteSettings.
-- Order.discount and OrderItem.price are intentionally preserved for historical data.

-- Drop Offer table (also removes the foreign key on productId which references Product)
DROP TABLE IF EXISTS "Offer";

-- Remove showOffersSection column from SiteSettings
ALTER TABLE "SiteSettings" DROP COLUMN IF EXISTS "showOffersSection";
