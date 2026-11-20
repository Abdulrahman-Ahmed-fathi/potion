import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { withDbRetry, is503Error } from "@/lib/db-retry";
import { lastStoreDateKeys, storeDateKey } from "@/lib/time";
import { createServerTiming } from "@/lib/server-timing";

export const dynamic = "force-dynamic";

export async function GET() {
  const timing = createServerTiming();
  const session = await timing.time("auth", () => auth());
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    // 31 days back so the oldest Egypt-day bucket is always fully covered.
    const thirtyDaysAgo = new Date(Date.now() - 31 * 24 * 60 * 60 * 1000);

    const [
      totalOrders,
      pendingOrders,
      totalProducts,
      revenueResult,
      recentOrders,
      ordersByDay,
      ordersByStatus,
      unreadMessages,
    ] = await timing.time("db", () =>
      withDbRetry(() =>
        Promise.all([
          prisma.order.count(),
          prisma.order.count({ where: { status: "PENDING" } }),
          prisma.product.count({ where: { isActive: true } }),
          prisma.order.aggregate({
            where: { status: "DELIVERED" },
            _sum: { total: true },
          }),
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
          prisma.order.findMany({
            where: { createdAt: { gte: thirtyDaysAgo } },
            select: { createdAt: true, total: true },
          }),
          prisma.order.groupBy({
            by: ["status"],
            _count: { status: true },
          }),
          prisma.contactMessage.count({ where: { isRead: false } }),
        ])
      )
    );

    // Buckets are Egypt calendar days (not UTC), so an order placed at 1 AM
    // Cairo time counts for that day.
    const dayMap = new Map<string, number>();
    for (const key of lastStoreDateKeys(30)) dayMap.set(key, 0);
    ordersByDay.forEach((o) => {
      const key = storeDateKey(o.createdAt);
      if (dayMap.has(key)) {
        dayMap.set(key, (dayMap.get(key) || 0) + 1);
      }
    });

    const ordersPerDay = Array.from(dayMap.entries()).map(([date, count]) => ({
      date,
      count,
    }));

    const response = NextResponse.json({
      totalOrders,
      pendingOrders,
      totalProducts,
      totalRevenue: revenueResult._sum.total || 0,
      recentOrders,
      ordersPerDay,
      ordersByStatus: ordersByStatus.map((s) => ({
        status: s.status,
        count: s._count.status,
      })),
      unreadMessages,
    });
    response.headers.set("Server-Timing", timing.header());
    return response;
  } catch (error) {
    if (is503Error(error)) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    console.error("Failed to fetch stats:", error);
    return NextResponse.json({ error: "Failed to fetch stats" }, { status: 500 });
  }
}
