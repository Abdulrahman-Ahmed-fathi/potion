// scripts/perf/test-idle-recovery.mjs
// Simulates post-idle reconnection: disconnects client, waits, then opens
// dashboard, orders, and products via withDbRetry to check for any unhandled Prisma errors.

import { prisma } from "../../lib/prisma.ts";
import { withDbRetry } from "../../lib/db-retry.ts";

async function testIdleRecovery() {
  console.log("=== SIMULATING IDLE RECONNECT ON DASHBOARD, ORDERS, PRODUCTS ===");

  console.log("1. Forcing pool disconnect (simulating idle socket close)...");
  await prisma.$disconnect();

  console.log("2. Opening Dashboard Home queries...");
  const dashboardStart = performance.now();
  const thirtyDaysAgo = new Date(Date.now() - 31 * 24 * 60 * 60 * 1000);
  let dashboardError = null;
  try {
    await withDbRetry(() =>
      Promise.all([
        prisma.order.groupBy({
          by: ["status"],
          _count: { status: true },
          _sum: { total: true },
        }),
        prisma.$queryRaw`
          SELECT 
            to_char("createdAt" AT TIME ZONE 'Africa/Cairo', 'YYYY-MM-DD') as day,
            COUNT(*)::int as count
          FROM "Order"
          WHERE "createdAt" >= ${thirtyDaysAgo}
          GROUP BY 1
          ORDER BY 1 ASC
        `,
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
        Promise.all([
          prisma.product.count({ where: { isActive: true } }),
          prisma.contactMessage.count({ where: { isRead: false } }),
        ]),
      ])
    );
    console.log(`   -> Dashboard Home recovered successfully in ${(performance.now() - dashboardStart).toFixed(2)} ms!`);
  } catch (err) {
    dashboardError = err;
    console.error("   -> Dashboard Error:", err);
  }

  console.log("3. Opening Orders List queries...");
  const ordersStart = performance.now();
  let ordersError = null;
  try {
    await withDbRetry(() =>
      Promise.all([
        prisma.order.groupBy({
          by: ["status"],
          _count: { status: true },
        }),
        prisma.order.findMany({
          take: 20,
          orderBy: { createdAt: "desc" },
        }),
        prisma.order.count(),
      ])
    );
    console.log(`   -> Orders List recovered successfully in ${(performance.now() - ordersStart).toFixed(2)} ms!`);
  } catch (err) {
    ordersError = err;
    console.error("   -> Orders Error:", err);
  }

  console.log("4. Opening Products List queries...");
  const productsStart = performance.now();
  let productsError = null;
  try {
    await withDbRetry(() =>
      Promise.all([
        prisma.product.findMany({
          take: 20,
          orderBy: { createdAt: "desc" },
        }),
        prisma.product.count(),
      ])
    );
    console.log(`   -> Products List recovered successfully in ${(performance.now() - productsStart).toFixed(2)} ms!`);
  } catch (err) {
    productsError = err;
    console.error("   -> Products Error:", err);
  }

  console.log("\n=== IDLE RECOVERY RESULT ===");
  if (!dashboardError && !ordersError && !productsError) {
    console.log("STATUS: SUCCESS — Zero Prisma errors appeared. All pages recovered and loaded data.");
  } else {
    console.log("STATUS: FAILED — Prisma error was encountered.");
  }

  await prisma.$disconnect();
}

testIdleRecovery().catch(console.error);
