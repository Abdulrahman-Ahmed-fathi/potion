-- Migration: rebrand_potion
-- The site is now named POTION. This migration:
--   1. changes the column defaults for new databases (matches schema.prisma), and
--   2. replaces ONLY legacy placeholder values left over from the previous
--      brand in the existing settings row. Anything the owner has customised
--      in Admin -> Settings is left untouched.

-- 1. Defaults
ALTER TABLE "SiteSettings" ALTER COLUMN "storeName" SET DEFAULT 'POTION';
ALTER TABLE "SiteSettings" ALTER COLUMN "tagline" SET DEFAULT '';
ALTER TABLE "SiteSettings" ALTER COLUMN "heroTitle" SET DEFAULT 'Welcome to POTION';

-- 2. Legacy values (idempotent: re-running changes nothing)
UPDATE "SiteSettings" SET "storeName" = 'POTION'
  WHERE "storeName" ILIKE '%maison%' OR "storeName" ILIKE '%bably%';

UPDATE "SiteSettings" SET "tagline" = ''
  WHERE "tagline" = 'Scents that tell your story';

UPDATE "SiteSettings" SET "heroTitle" = 'Welcome to POTION'
  WHERE "heroTitle" = 'Discover Your Signature Scent';

UPDATE "SiteSettings" SET "heroSubtitle" = ''
  WHERE "heroSubtitle" = 'Curated luxury fragrances for those who appreciate the art of perfumery';

-- Placeholder contact e-mail from the old seed data (not a real POTION address).
UPDATE "SiteSettings" SET "email" = ''
  WHERE "email" = 'hello@maisondeparfum.com';

-- Free-text fields: only swap the old brand name, keep the owner's wording.
UPDATE "SiteSettings" SET "aboutText" = REPLACE("aboutText", 'Maison de Parfum', 'POTION')
  WHERE "aboutText" LIKE '%Maison de Parfum%';
