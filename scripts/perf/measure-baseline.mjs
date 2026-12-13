// scripts/perf/measure-baseline.mjs
// Measures baseline performance for Admin Dashboard, Orders API, and Products API.

import { prisma } from "../../lib/prisma.ts";
import { lastStoreDateKeys, storeDateKey } from "../../lib/time.ts";
import { productInclude } from "../../lib/products.ts";

async function measureBaseline() {
  console.log("=== PHASE 1: MEASURING BASELINE PERFORMANCE ===\n");

  // Ping to ensure connection is ready
  console.log("0. Warmup ping...");
  const pingStart = performance.now();
  await prisma.$queryRaw`SELECT 1 as ping`;
  console.log(`   -> Ping elapsed: ${(performance.now() - pingStart).toFixed(2)} ms\n`);

  // 1. Dashboard queries (sequential to prevent cold pool exhaustion)
  console.log("1. Measuring Dashboard Data Queries (/api/admin/stats)...");
  const statsStart = performance.now();
  const thirtyDaysAgo = new Date(Date.now() - 31 * 24 * 60 * 60 * 1000);

  const totalOrders = await prisma.order.count();
  const pendingOrders = await prisma.order.count({ where: { status: "PENDING" } });
  const totalProducts = await prisma.product.count({ where: { isActive: true } });
  const revenueResult = await prisma.order.aggregate({
    where: { status: "DELIVERED" },
    _sum: { total: true },
  });
  const recentOrders = await prisma.order.findMany({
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
  });
  const ordersByDay = await prisma.order.findMany({
    where: { createdAt: { gte: thirtyDaysAgo } },
    select: { createdAt: true, total: true },
  });
  const ordersByStatus = await prisma.order.groupBy({
    by: ["status"],
    _count: { status: true },
  });
  const unreadMessages = await prisma.contactMessage.count({ where: { isRead: false } });

  const dayMap = new Map();
  for (const key of lastStoreDateKeys(30)) dayMap.set(key, 0);
  ordersByDay.forEach((o) => {
    const key = storeDateKey(o.createdAt);
    if (dayMap.has(key)) dayMap.set(key, (dayMap.get(key) || 0) + 1);
  });

  const statsElapsed = performance.now() - statsStart;
  console.log(`   -> Total Dashboard Data Fetch Time (8 unoptimized queries): ${statsElapsed.toFixed(2)} ms\n`);

  // 2. Orders list query simulation
  console.log("2. Measuring Orders List Data Fetching (/api/admin/orders)...");
  const ordersStart = performance.now();
  const orders = await prisma.order.findMany({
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
    take: 20,
  });
  const ordersTotal = await prisma.order.count();
  const statusCounts = await prisma.order.groupBy({
    by: ["status"],
    _count: { status: true },
  });
  const ordersElapsed = performance.now() - ordersStart;
  console.log(`   -> Orders List Data Fetch Time (3 queries): ${ordersElapsed.toFixed(2)} ms (${orders.length} orders retrieved)\n`);

  // 3. Products list query simulation
  console.log("3. Measuring Products List Data Fetching (/api/admin/products)...");
  const productsStart = performance.now();
  const products = await prisma.product.findMany({
    include: {
      ...productInclude,
      _count: { select: { orderItems: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  const productsElapsed = performance.now() - productsStart;
  console.log(`   -> Products List Data Fetch Time (heavy unpaginated query with full bundles): ${productsElapsed.toFixed(2)} ms (${products.length} products retrieved)\n`);

  // 4. Admin Layout Badges query simulation
  console.log("4. Measuring Admin Layout Badges Fetching (layout.tsx)...");
  const layoutStart = performance.now();
  const pendingCount = await prisma.order.count({ where: { status: "PENDING" } });
  const unread = await prisma.contactMessage.count({ where: { isRead: false } });
  const layoutElapsed = performance.now() - layoutStart;
  console.log(`   -> Layout Badges Fetch Time (2 uncached queries): ${layoutElapsed.toFixed(2)} ms\n`);

  console.log("=== BASELINE MEASUREMENT COMPLETE ===");
  await prisma.$disconnect();
}

measureBaseline().catch(console.error);
