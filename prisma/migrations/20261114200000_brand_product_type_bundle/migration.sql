-- CreateEnum
CREATE TYPE "ProductType" AS ENUM ('PERFUME', 'SKINCARE', 'HAIRCARE', 'BODYCARE', 'BUNDLE', 'OTHER');

-- CreateTable
CREATE TABLE "Brand" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "logoUrl" TEXT,
    "description" TEXT,
    "isOwn" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Brand_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Brand_name_key" ON "Brand"("name");

-- CreateIndex
CREATE UNIQUE INDEX "Brand_slug_key" ON "Brand"("slug");

-- AlterTable Product
ALTER TABLE "Product" ADD COLUMN "type" "ProductType" NOT NULL DEFAULT 'PERFUME';
ALTER TABLE "Product" ADD COLUMN "brandId" TEXT;
ALTER TABLE "Product" ADD COLUMN "concentration" TEXT;
ALTER TABLE "Product" ADD COLUMN "fragranceFamily" TEXT;
ALTER TABLE "Product" ADD COLUMN "topNotes" TEXT;
ALTER TABLE "Product" ADD COLUMN "heartNotes" TEXT;
ALTER TABLE "Product" ADD COLUMN "baseNotes" TEXT;
ALTER TABLE "Product" ADD COLUMN "skinType" TEXT;
ALTER TABLE "Product" ADD COLUMN "keyIngredients" TEXT;
ALTER TABLE "Product" ADD COLUMN "howToUse" TEXT;

-- AddForeignKey
ALTER TABLE "Product" ADD CONSTRAINT "Product_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "Brand"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- CreateTable BundleItem
CREATE TABLE "BundleItem" (
    "id" TEXT NOT NULL,
    "bundleId" TEXT NOT NULL,
    "variantId" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BundleItem_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "BundleItem_bundleId_idx" ON "BundleItem"("bundleId");
CREATE INDEX "BundleItem_variantId_idx" ON "BundleItem"("variantId");

-- AddForeignKey
ALTER TABLE "BundleItem" ADD CONSTRAINT "BundleItem_bundleId_fkey" FOREIGN KEY ("bundleId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "BundleItem" ADD CONSTRAINT "BundleItem_variantId_fkey" FOREIGN KEY ("variantId") REFERENCES "ProductVariant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AlterTable OrderItem
ALTER TABLE "OrderItem" ADD COLUMN "bundleItemsSnapshot" TEXT;

-- AlterTable SiteSettings
ALTER TABLE "SiteSettings" ADD COLUMN "heroPrimaryCtaText" TEXT NOT NULL DEFAULT 'Shop Products';
ALTER TABLE "SiteSettings" ADD COLUMN "heroPrimaryCtaLink" TEXT NOT NULL DEFAULT '/products';
ALTER TABLE "SiteSettings" ADD COLUMN "heroSecondaryCtaText" TEXT NOT NULL DEFAULT 'View Bundles';
ALTER TABLE "SiteSettings" ADD COLUMN "heroSecondaryCtaLink" TEXT NOT NULL DEFAULT '/bundles';
ALTER TABLE "SiteSettings" ADD COLUMN "trustStripItems" TEXT NOT NULL DEFAULT '[]';
ALTER TABLE "SiteSettings" ADD COLUMN "homepageSections" TEXT NOT NULL DEFAULT '[]';
ALTER TABLE "SiteSettings" ADD COLUMN "featuredBundleIds" TEXT NOT NULL DEFAULT '[]';
ALTER TABLE "SiteSettings" ADD COLUMN "featuredCategoryIds" TEXT NOT NULL DEFAULT '[]';
ALTER TABLE "SiteSettings" ADD COLUMN "featuredBrandIds" TEXT NOT NULL DEFAULT '[]';
ALTER TABLE "SiteSettings" ADD COLUMN "brandStoryTitle" TEXT NOT NULL DEFAULT 'The POTION Story';
ALTER TABLE "SiteSettings" ADD COLUMN "brandStoryText" TEXT NOT NULL DEFAULT '';

-- Backfill: create default POTION brand and assign existing products to it
INSERT INTO "Brand" ("id", "name", "slug", "description", "isOwn", "isActive", "sortOrder", "updatedAt")
VALUES ('potion-brand-singleton', 'POTION', 'potion', 'The official POTION house collection: crafted perfumes, skincare, haircare and body care.', true, true, 0, CURRENT_TIMESTAMP)
ON CONFLICT ("slug") DO UPDATE SET "isOwn" = true;

UPDATE "Product" SET "brandId" = 'potion-brand-singleton' WHERE "brandId" IS NULL;

