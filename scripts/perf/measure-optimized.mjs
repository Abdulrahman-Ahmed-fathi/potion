// scripts/perf/measure-optimized.mjs
// Measures post-optimization performance for Dashboard, Orders, Products, and Badges.

import { prisma } from "../../lib/prisma.ts";
import { withDbRetry } from "../../lib/db-retry.ts";
import { Prisma } from "@prisma/client";

async function measureOptimized() {
  console.log("=== PHASE 6: MEASURING OPTIMIZED PERFORMANCE ===\n");

  // Ping to ensure connection is ready
  console.log("0. Warmup ping...");
  const pingStart = performance.now();
  await withDbRetry(() => prisma.$queryRaw`SELECT 1 as ping`);
  console.log(`   -> Ping elapsed: ${(performance.now() - pingStart).toFixed(2)} ms\n`);

  // 1. Optimized Dashboard Home Queries (single Promise.all, max 4 queries)
  console.log("1. Measuring Optimized Dashboard Home Queries (4 concurrent queries)...");
  const thirtyDaysAgo = new Date(Date.now() - 31 * 24 * 60 * 60 * 1000);
  const dashboardStart = performance.now();

  const [orderStatsByStatus, dailyBucketsRaw, recentOrders, extraCounts] = await withDbRetry(() =>
    Promise.all([
      // Query 1: Order counts and revenue grouped by status
      prisma.order.groupBy({
        by: ["status"],
        _count: { status: true },
        _sum: { total: true },
      }),

      // Query 2: Daily order counts for the last 30 days in Egypt time
      prisma.$queryRaw`
        SELECT 
          to_char("createdAt" AT TIME ZONE 'Africa/Cairo', 'YYYY-MM-DD') as day,
          COUNT(*)::int as count
        FROM "Order"
        WHERE "createdAt" >= ${thirtyDaysAgo}
        GROUP BY 1
        ORDER BY 1 ASC
      `,

      // Query 3: Recent 5 orders with minimal fields
      prisma.order.findMany({
        take: 5,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          orderNumber: true,
          firstName: true,
          lastName: true,
          total: true,
          status: true,
          createdAt: true,
        },
      }),

      // Query 4: Consolidated secondary counts
      Promise.all([
        prisma.product.count({ where: { isActive: true } }),
        prisma.contactMessage.count({ where: { isRead: false } }),
      ]),
    ])
  );

  const dashboardElapsed = performance.now() - dashboardStart;
  console.log(`   -> Optimized Dashboard Fetch Time (Promise.all concurrent): ${dashboardElapsed.toFixed(2)} ms\n`);

  // 2. Optimized Orders List Query (findMany + count + groupBy in Promise.all)
  console.log("2. Measuring Optimized Orders List Query (paginated 20, concurrent)...");
  const ordersStart = performance.now();
  const [orders, ordersTotal, statusCountsRaw] = await withDbRetry(() =>
    Promise.all([
      prisma.order.findMany({
        where: {},
        include: {
          items: {
            select: {
              name: true,
              size: true,
              quantity: true,
              price: true,
              bundleItemsSnapshot: true,
            },
          },
          _count: { select: { items: true } },
        },
        orderBy: { createdAt: "desc" },
        skip: 0,
        take: 20,
      }),
      prisma.order.count({ where: {} }),
      prisma.order.groupBy({
        by: ["status"],
        _count: { status: true },
      }),
    ])
  );
  const ordersElapsed = performance.now() - ordersStart;
  console.log(`   -> Optimized Orders List Time: ${ordersElapsed.toFixed(2)} ms (${orders.length} orders retrieved, total: ${ordersTotal})\n`);

  // 3. Optimized Products List Query (paginated 20, list fields only, no bundle tree)
  console.log("3. Measuring Optimized Products List Query (paginated 20, list fields only)...");
  const productsStart = performance.now();
  const productListSelect = {
    id: true,
    name: true,
    slug: true,
    type: true,
    stock: true,
    price: true,
    comparePrice: true,
    isActive: true,
    createdAt: true,
    brand: { select: { id: true, name: true } },
    category: { select: { id: true, name: true } },
    images: true,
    variants: { select: { id: true, size: true, price: true, stock: true, isDefault: true } },
    _count: { select: { orderItems: true } },
  };

  const [products, productsTotal] = await withDbRetry(() =>
    Promise.all([
      prisma.product.findMany({
        select: productListSelect,
        orderBy: { createdAt: "desc" },
        skip: 0,
        take: 20,
      }),
      prisma.product.count(),
    ])
  );
  const productsElapsed = performance.now() - productsStart;
  console.log(`   -> Optimized Products List Time: ${productsElapsed.toFixed(2)} ms (${products.length} products retrieved, total: ${productsTotal})\n`);

  // 4. Optimized Badges Query (combined single promise)
  console.log("4. Measuring Optimized Badges Query...");
  const badgesStart = performance.now();
  const [pendingCount, unreadMessages] = await withDbRetry(() =>
    Promise.all([
      prisma.order.count({ where: { status: "PENDING" } }),
      prisma.contactMessage.count({ where: { isRead: false } }),
    ])
  );
  const badgesElapsed = performance.now() - badgesStart;
  console.log(`   -> Optimized Badges Time: ${badgesElapsed.toFixed(2)} ms (pending: ${pendingCount}, unread: ${unreadMessages})\n`);

  console.log("=== OPTIMIZED MEASUREMENT COMPLETE ===");
  await prisma.$disconnect();
}

measureOptimized().catch(console.error);
