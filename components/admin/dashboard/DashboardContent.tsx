import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { withDbRetry } from "@/lib/db-retry";
import { lastStoreDateKeys } from "@/lib/time";
import { formatPrice } from "@/lib/utils";
import { PageHeader } from "@/components/admin/PageHeader";
import { StatsCard } from "@/components/admin/StatsCard";
import { OrderStatusBadge } from "@/components/admin/OrderStatusBadge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { DashboardCharts } from "./DashboardCharts";
import { LowStockCard } from "./LowStockCard";
import { filterLowStockProducts } from "@/lib/products-helpers";
import type { OrderStatus } from "@/lib/validations";
import { getAdminTranslator } from "@/lib/admin-i18n";
import type { AppLocale } from "@/i18n/routing";

export function DashboardSkeleton({ locale = "en" }: { locale?: AppLocale }) {
  const t = getAdminTranslator(locale);
  return (
    <div className="space-y-6">
      <PageHeader
        title={t("admin.dashboard.title")}
        description={t("admin.dashboard.description")}
      />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-28 animate-pulse rounded-2xl bg-blush/20" />
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="h-72 animate-pulse rounded-2xl bg-blush/10" />
        <div className="h-72 animate-pulse rounded-2xl bg-blush/10" />
      </div>
      <div className="h-64 animate-pulse rounded-2xl bg-blush/10" />
    </div>
  );
}

export async function DashboardContent({ locale = "en" }: { locale?: AppLocale }) {
  const t = getAdminTranslator(locale);
  const thirtyDaysAgo = new Date(Date.now() - 31 * 24 * 60 * 60 * 1000);

  // Single Promise.all with at most 4 queries
  const [orderStatsRaw, dailyCountsRaw, recentOrders, countSummaryRaw, lowStockCandidates] =
    await withDbRetry(() =>
      Promise.all([
        // Query 1: Group by status for totals, pending, delivered revenue, and status breakdown
        prisma.order.groupBy({
          by: ["status"],
          _count: { status: true },
          _sum: { total: true },
        }),
        // Query 2: Daily counts grouped by Egypt day (Cairo timezone) directly in SQL
        prisma.$queryRaw<Array<{ day: string; count: number }>>`
          SELECT 
            TO_CHAR(DATE_TRUNC('day', "createdAt" AT TIME ZONE 'Africa/Cairo'), 'YYYY-MM-DD') AS day,
            COUNT(*)::int AS count
          FROM "Order"
          WHERE "createdAt" >= ${thirtyDaysAgo}
          GROUP BY 1
          ORDER BY 1 ASC
        `,
        // Query 3: Recent 5 orders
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
        // Query 4: Active products and unread messages count in a single query
        prisma.$queryRaw<Array<{ activeProducts: number; unreadMessages: number }>>`
          SELECT 
            (SELECT COUNT(*)::int FROM "Product" WHERE "isActive" = true) AS "activeProducts",
            (SELECT COUNT(*)::int FROM "ContactMessage" WHERE "isRead" = false) AS "unreadMessages"
        `,
        // Query 5: Low-stock product candidates
        prisma.product.findMany({
          where: { type: { not: "BUNDLE" } },
          select: {
            id: true,
            name: true,
            slug: true,
            type: true,
            stock: true,
            lowStockThreshold: true,
            isActive: true,
            variants: {
              select: { id: true, size: true, stock: true },
              orderBy: { sortOrder: "asc" },
            },
          },
        }),
      ])
    );

  const lowStockItems = filterLowStockProducts(lowStockCandidates);

  // Process Query 1 results
  let totalOrders = 0;
  let pendingOrders = 0;
  let totalRevenue = 0;
  const ordersByStatus: Array<{ status: string; count: number }> = [];

  for (const s of orderStatsRaw) {
    totalOrders += s._count.status;
    if (s.status === "PENDING") {
      pendingOrders = s._count.status;
    }
    if (s.status === "DELIVERED") {
      totalRevenue = s._sum.total || 0;
    }
    ordersByStatus.push({
      status: s.status,
      count: s._count.status,
    });
  }

  // Process Query 2 results: populate Egypt days map
  const dayMap = new Map<string, number>();
  for (const key of lastStoreDateKeys(30)) {
    dayMap.set(key, 0);
  }
  for (const row of dailyCountsRaw) {
    if (dayMap.has(row.day)) {
      dayMap.set(row.day, Number(row.count) || 0);
    }
  }
  const ordersPerDay = Array.from(dayMap.entries()).map(([date, count]) => ({
    date,
    count,
  }));

  // Process Query 4 results
  const countsSummary = countSummaryRaw[0] || { activeProducts: 0, unreadMessages: 0 };
  const totalProducts = Number(countsSummary.activeProducts) || 0;

  const isEmpty = totalOrders === 0 && totalProducts === 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("admin.dashboard.title")}
        description={t("admin.dashboard.description")}
        actions={
          <div className="flex gap-2">
            <Button asChild variant="outline" size="sm" className="rounded-xl border-line">
              <Link href="/admin/products">{t("admin.dashboard.manageProducts")}</Link>
            </Button>
            <Button asChild size="sm" className="rounded-xl bg-primary text-white hover:bg-primary-hover">
              <Link href="/admin/orders">{t("admin.dashboard.viewOrders")}</Link>
            </Button>
          </div>
        }
      />

      {isEmpty && (
        <div className="rounded-2xl border border-dashed border-line bg-surface p-8 text-center">
          <h2 className="text-lg font-medium text-ink">{t("admin.dashboard.welcome")}</h2>
          <p className="mt-2 text-muted">{t("admin.dashboard.emptyHint")}</p>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatsCard title={t("admin.dashboard.totalOrders")} value={totalOrders} />
        <StatsCard title={t("admin.dashboard.pendingOrders")} value={pendingOrders} accent="amber" />
        <StatsCard title={t("admin.dashboard.activeProducts")} value={totalProducts} />
        <StatsCard title={t("admin.dashboard.revenue")} value={totalRevenue} prefix="EGP " />
      </div>

      <DashboardCharts
        ordersPerDay={ordersPerDay}
        ordersByStatus={ordersByStatus}
        locale={locale}
      />

      <LowStockCard items={lowStockItems} locale={locale} />

      <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-luxury-sm">
        <div className="border-b border-line px-6 py-4 bg-surface">
          <h2 className="font-sans text-base font-semibold tracking-wide text-primary">{t("admin.dashboard.recentOrders")}</h2>
        </div>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("admin.dashboard.orderNumber")}</TableHead>
                <TableHead>{t("admin.dashboard.customer")}</TableHead>
                <TableHead>{t("admin.dashboard.total")}</TableHead>
                <TableHead>{t("admin.dashboard.status")}</TableHead>
                <TableHead>{t("admin.dashboard.date")}</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {recentOrders.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-muted">
                    {t("admin.dashboard.noOrdersYet")}
                  </TableCell>
                </TableRow>
              ) : (
                recentOrders.map((order) => (
                  <TableRow key={order.id}>
                    <TableCell className="font-medium">{order.orderNumber}</TableCell>
                    <TableCell>
                      {order.firstName} {order.lastName}
                    </TableCell>
                    <TableCell>{formatPrice(order.total)}</TableCell>
                    <TableCell>
                      <OrderStatusBadge status={order.status as OrderStatus} locale={locale} />
                    </TableCell>
                    <TableCell>
                      {new Date(order.createdAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      <Link
                        href={`/admin/orders/${order.id}`}
                        className="text-primary hover:underline font-medium"
                      >
                        {t("admin.dashboard.view")}
                      </Link>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  );
}
