/**
 * Safely remove only the 23 demo products created by seed-demo-catalog.ts.
 *
 * Default behavior is DRY RUN. No records are deleted unless
 * CONFIRM_DEMO_CATALOG_DELETE=YES is set in the environment.
 *
 * Run from the project root:
 *   npx ts-node .\prisma\remove-demo-catalog.ts
 *
 * To actually delete after reviewing the dry-run output (PowerShell):
 *   $env:CONFIRM_DEMO_CATALOG_DELETE = "YES"
 *   npx ts-node .\prisma\remove-demo-catalog.ts
 *   Remove-Item Env:CONFIRM_DEMO_CATALOG_DELETE
 */

import "dotenv/config";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

// Exact slugs from prisma/seed-demo-catalog.ts. Do not broaden this to
// every product whose slug starts with "demo-".
const DEMO_PRODUCT_SLUGS = [
  "demo-potion-noir-edp",
  "demo-potion-velvet-rose",
  "demo-potion-oud-royale",
  "demo-potion-citrus-bloom",
  "demo-potion-amber-muse",
  "demo-potion-aqua-intense",
  "demo-afnan-9pm",
  "demo-afnan-turathi-blue",
  "demo-afnan-supremacy-silver",
  "demo-asdaaf-ameer-al-arab",
  "demo-asdaaf-ameerat-prive-rose",
  "demo-asdaaf-andaleeb",
  "demo-vanilla-glow-body-lotion",
  "demo-golden-hour-body-mist",
  "demo-velvet-sugar-body-scrub",
  "demo-pure-balance-cleanser",
  "demo-dew-drop-serum",
  "demo-cloud-soft-moisturizer",
  "demo-gentle-glow-toner",
  "demo-strength-shine-shampoo",
  "demo-smooth-silk-conditioner",
  "demo-deep-repair-hair-mask",
  "demo-argan-finish-serum",
] as const;

async function main() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is missing. Check your project's .env file.");
  }

  const products = await prisma.product.findMany({
    where: { slug: { in: [...DEMO_PRODUCT_SLUGS] } },
    select: {
      id: true,
      name: true,
      slug: true,
      createdAt: true,
      _count: { select: { variants: true, orderItems: true } },
    },
    orderBy: { slug: "asc" },
  });

  console.log(`\nMatched ${products.length} of ${DEMO_PRODUCT_SLUGS.length} demo product slugs:`);
  for (const product of products) {
    console.log(
      `- ${product.slug} | ${product.name} | created: ${product.createdAt.toISOString()} | variants: ${product._count.variants} | order items: ${product._count.orderItems}`
    );
  }

  if (products.length === 0) {
    console.log("\nNo matching demo products found. Nothing to delete.");
    return;
  }

  const linkedToOrders = products.filter((product) => product._count.orderItems > 0);
  if (linkedToOrders.length > 0) {
    console.error(
      "\nABORTED: Some demo products are linked to orders. No products were deleted."
    );
    for (const product of linkedToOrders) {
      console.error(`- ${product.slug}: ${product._count.orderItems} order item(s)`);
    }
    console.error(
      "Do not delete these products manually; existing order history must be preserved."
    );
    process.exitCode = 1;
    return;
  }

  if (process.env.CONFIRM_DEMO_CATALOG_DELETE !== "YES") {
    console.log("\nDRY RUN ONLY: no database records were changed.");
    console.log("Review the names and created timestamps. The original seed skipped any product whose slug already existed, so do not confirm deletion for any pre-existing product in this list.");
    console.log("Review the matched slugs above. To confirm deletion in PowerShell:");
    console.log('  $env:CONFIRM_DEMO_CATALOG_DELETE = "YES"');
    console.log("  npx ts-node .\\prisma\\remove-demo-catalog.ts");
    console.log("  Remove-Item Env:CONFIRM_DEMO_CATALOG_DELETE");
    return;
  }

  const deletedCount = await prisma.$transaction(async (tx) => {
    // Recheck inside the transaction immediately before deleting.
    const currentProducts = await tx.product.findMany({
      where: { slug: { in: [...DEMO_PRODUCT_SLUGS] } },
      select: { id: true, slug: true },
    });
    const currentIds = currentProducts.map((product) => product.id);

    if (currentIds.length === 0) return 0;

    const orderItemCount = await tx.orderItem.count({
      where: { productId: { in: currentIds } },
    });

    if (orderItemCount > 0) {
      throw new Error(
        `Deletion stopped: ${orderItemCount} order item(s) now reference demo products. No product was intentionally deleted.`
      );
    }

    const result = await tx.product.deleteMany({
      where: { id: { in: currentIds } },
    });

    return result.count;
  });

  console.log(`\nSuccessfully deleted ${deletedCount} demo product(s).`);
  console.log("Their ProductVariant records are removed by the schema's onDelete: Cascade relation.");
  console.log("Categories were intentionally left untouched.");
  console.log("Uploaded Cloudinary images, if any, are not deleted by this script.");
  console.log("No orders, admin users, settings, or non-demo products were targeted.\n");
}

main()
  .catch((error: unknown) => {
    console.error("\nDemo catalog cleanup failed:");
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
