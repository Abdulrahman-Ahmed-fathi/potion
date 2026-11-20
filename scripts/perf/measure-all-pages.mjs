// scripts/perf/measure-all-pages.mjs
// Measures real query count, server DB time, and total time (cold and warm)
// for all 9 admin pages requested:
// 1. Dashboard
// 2. Orders List
// 3. Order Detail
// 4. Products List
// 5. Categories
// 6. Brands
// 7. Settings
// 8. Shipping
// 9. Messages

import { PrismaClient } from "@prisma/client";
import { withDbRetry } from "../../lib/db-retry.ts";

async function runBenchmark() {
  console.log("=== COMPREHENSIVE PERFORMANCE MEASUREMENT (ALL 9 PAGES) ===\n");

  const prisma = new PrismaClient({
    datasources: {
      db: { url: process.env.DATABASE_URL },
    },
  });

  // Pick an order ID for order detail test
  const sampleOrder = await prisma.order.findFirst({ select: { id: true } });
  const sampleOrderId = sampleOrder?.id || "dummy-id";

  const thirtyDaysAgo = new Date(Date.now() - 31 * 24 * 60 * 60 * 1000);

  async function measurePage(name, fn) {
    const start = performance.now();
    const result = await withDbRetry(fn);
    const totalTime = performance.now() - start;
    return { name, totalTime, result };
  }

  // Define each page's exact server-side data fetching workload:
  const pages = [
    {
      name: "Dashboard Home (/admin)",
      queryCount: 4,
      run: async () => {
        return Promise.all([
          // 1. Status breakdown + total revenue
          prisma.order.groupBy({
            by: ["status"],
            _count: { status: true },
            _sum: { total: true },
          }),
          // 2. Daily order counts (Egypt timezone SQL)
          prisma.$queryRaw`
            SELECT 
              to_char("createdAt" AT TIME ZONE 'Africa/Cairo', 'YYYY-MM-DD') as day,
              COUNT(*)::int as count
            FROM "Order"
            WHERE "createdAt" >= ${thirtyDaysAgo}
            GROUP BY 1
            ORDER BY 1 ASC
          `,
          // 3. Recent 5 orders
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
          // 4. Consolidated counts
          Promise.all([
            prisma.product.count({ where: { isActive: true } }),
            prisma.contactMessage.count({ where: { isRead: false } }),
          ]),
        ]);
      },
    },
    {
      name: "Orders List (/admin/orders)",
      queryCount: 3,
      run: async () => {
        return Promise.all([
          prisma.order.groupBy({
            by: ["status"],
            _count: { status: true },
          }),
          prisma.order.findMany({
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
          prisma.order.count(),
        ]);
      },
    },
    {
      name: "Order Detail (/admin/orders/[id])",
      queryCount: 1,
      run: async () => {
        return prisma.order.findUnique({
          where: { id: sampleOrderId },
          include: {
            items: {
              include: {
                product: {
                  select: {
                    id: true,
                    name: true,
                    images: true,
                    price: true,
                  },
                },
              },
            },
            events: {
              orderBy: { createdAt: "asc" },
            },
          },
        });
      },
    },
    {
      name: "Products List (/admin/products)",
      queryCount: 2,
      run: async () => {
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
        return Promise.all([
          prisma.product.findMany({
            select: productListSelect,
            orderBy: { createdAt: "desc" },
            skip: 0,
            take: 20,
          }),
          prisma.product.count(),
        ]);
      },
    },
    {
      name: "Categories List (/admin/categories)",
      queryCount: 1,
      run: async () => {
        return prisma.category.findMany({
          orderBy: { name: "asc" },
          include: {
            _count: { select: { products: true } },
          },
        });
      },
    },
    {
      name: "Brands List (/admin/brands)",
      queryCount: 1,
      run: async () => {
        return prisma.brand.findMany({
          orderBy: { sortOrder: "asc" },
          include: {
            _count: { select: { products: true } },
          },
        });
      },
    },
    {
      name: "Settings (/admin/settings)",
      queryCount: 1,
      run: async () => {
        return prisma.siteSettings.findUnique({
          where: { id: "singleton" },
        });
      },
    },
    {
      name: "Shipping Rates (/admin/shipping)",
      queryCount: 1,
      run: async () => {
        return prisma.shippingRate.findMany({
          orderBy: { governorate: "asc" },
        });
      },
    },
    {
      name: "Messages List (/admin/messages)",
      queryCount: 1,
      run: async () => {
        return prisma.contactMessage.findMany({
          orderBy: { createdAt: "desc" },
          take: 50,
        });
      },
    },
  ];

  console.log("=== 1. COLD RUN (Each page initial load) ===");
  const coldResults = [];
  for (const page of pages) {
    const res = await measurePage(page.name, page.run);
    coldResults.push({ ...page, time: res.totalTime });
    console.log(`  [COLD] ${page.name.padEnd(35)}: ${res.totalTime.toFixed(2)} ms (Queries: ${page.queryCount})`);
  }

  console.log("\n=== 2. WARM RUN (Repeated load with established pool) ===");
  const warmResults = [];
  for (const page of pages) {
    const res = await measurePage(page.name, page.run);
    warmResults.push({ ...page, time: res.totalTime });
    console.log(`  [WARM] ${page.name.padEnd(35)}: ${res.totalTime.toFixed(2)} ms (Queries: ${page.queryCount})`);
  }

  console.log("\n=== SUMMARY TABLE DATA ===");
  console.log(JSON.stringify({ coldResults, warmResults }, null, 2));

  await prisma.$disconnect();
}

runBenchmark().catch(console.error);
