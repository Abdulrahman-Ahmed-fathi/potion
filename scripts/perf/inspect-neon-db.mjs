// scripts/perf/inspect-neon-db.mjs
// Inspects indexes, row counts, and server parameters directly from Neon.

import { PrismaClient } from "@prisma/client";

async function inspectDb() {
  const prisma = new PrismaClient();

  console.log("=== 1. NEON DATABASE & SERVER INFO ===");
  const version = await prisma.$queryRaw`SELECT version()`;
  const dbName = await prisma.$queryRaw`SELECT current_database(), current_user`;
  const timeZone = await prisma.$queryRaw`SHOW TimeZone`;
  console.log("PostgreSQL Version:", version[0].version);
  console.log("Database & User:", dbName[0]);
  console.log("Server TimeZone:", timeZone[0]);

  console.log("\n=== 2. TABLE ROW COUNTS ===");
  const orderCount = await prisma.order.count();
  const orderItemCount = await prisma.orderItem.count();
  const productCount = await prisma.product.count();
  const productVariantCount = await prisma.productVariant.count();
  const contactMessageCount = await prisma.contactMessage.count();

  console.log(`Order:          ${orderCount}`);
  console.log(`OrderItem:      ${orderItemCount}`);
  console.log(`Product:        ${productCount}`);
  console.log(`ProductVariant: ${productVariantCount}`);
  console.log(`ContactMessage: ${contactMessageCount}`);

  console.log("\n=== 3. INDEXES ON 'Order' TABLE ===");
  const orderIndexes = await prisma.$queryRaw`
    SELECT indexname, indexdef 
    FROM pg_indexes 
    WHERE tablename = 'Order'
    ORDER BY indexname;
  `;
  orderIndexes.forEach((idx) => console.log(` - ${idx.indexname}:\n     ${idx.indexdef}`));

  console.log("\n=== 4. INDEXES ON 'OrderItem' TABLE ===");
  const orderItemIndexes = await prisma.$queryRaw`
    SELECT indexname, indexdef 
    FROM pg_indexes 
    WHERE tablename = 'OrderItem'
    ORDER BY indexname;
  `;
  orderItemIndexes.forEach((idx) => console.log(` - ${idx.indexname}:\n     ${idx.indexdef}`));

  console.log("\n=== 5. INDEXES ON 'Product' TABLE ===");
  const productIndexes = await prisma.$queryRaw`
    SELECT indexname, indexdef 
    FROM pg_indexes 
    WHERE tablename = 'Product'
    ORDER BY indexname;
  `;
  productIndexes.forEach((idx) => console.log(` - ${idx.indexname}:\n     ${idx.indexdef}`));

  console.log("\n=== 6. INDEXES ON 'ProductVariant' & 'ContactMessage' ===");
  const otherIndexes = await prisma.$queryRaw`
    SELECT tablename, indexname, indexdef 
    FROM pg_indexes 
    WHERE tablename IN ('ProductVariant', 'ContactMessage')
    ORDER BY tablename, indexname;
  `;
  otherIndexes.forEach((idx) => console.log(` - [${idx.tablename}] ${idx.indexname}:\n     ${idx.indexdef}`));

  await prisma.$disconnect();
}

inspectDb().catch(console.error);
