import { requireAdminPage } from "@/lib/admin-auth";
import { buildPhoneSearchVariants } from "@/lib/orders-helpers";
import { prisma } from "@/lib/prisma";
import { withDbRetry } from "@/lib/db-retry";
import { Prisma } from "@prisma/client";
import { PageHeader } from "@/components/admin/PageHeader";
import { isAppLocale } from "@/i18n/routing";
import { getAdminTranslator } from "@/lib/admin-i18n";
import { OrderFilters } from "@/components/admin/orders/OrderFilters";
import { OrdersTable, type EnrichedOrder } from "@/components/admin/orders/OrdersTable";
import { ORDER_STATUSES, type OrderStatus } from "@/lib/validations";

export const dynamic = "force-dynamic";

interface AdminOrdersPageProps {
  searchParams: {
    status?: string;
    q?: string;
    search?: string;
    from?: string;
    to?: string;
    governorate?: string;
    page?: string;
    limit?: string;
    sort?: string;
  };
}

export default async function AdminOrdersPage({
  searchParams,
}: AdminOrdersPageProps) {
  const adminUser = await requireAdminPage();
  const uiLocale = isAppLocale(adminUser.locale) ? adminUser.locale : "en";
  const t = getAdminTranslator(uiLocale);
  const page = Math.max(1, Number(searchParams.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(searchParams.limit) || 20));
  const searchTerm = (searchParams.q || searchParams.search || "").trim();
  const gov = searchParams.governorate?.trim();
  const sort = searchParams.sort || "createdAt_desc";

  // Search by orderNumber, customer name, normalized Egyptian phone
  const searchFilter: Prisma.OrderWhereInput = {};
  if (searchTerm) {
    const phoneVariants = buildPhoneSearchVariants(searchTerm);
    searchFilter.OR = [
      { orderNumber: { contains: searchTerm, mode: "insensitive" } },
      { firstName: { contains: searchTerm, mode: "insensitive" } },
      { lastName: { contains: searchTerm, mode: "insensitive" } },
      { phone: { contains: searchTerm, mode: "insensitive" } },
      ...phoneVariants.map((variant) => ({
        phone: { contains: variant, mode: "insensitive" as const },
      })),
    ];
  }

  // Governorate
  if (gov && gov.toLowerCase() !== "all") {
    searchFilter.governorate = { equals: gov, mode: "insensitive" };
  }

  // Date range
  if (searchParams.from || searchParams.to) {
    searchFilter.createdAt = {};
    if (searchParams.from) {
      const fromDate = new Date(searchParams.from);
      if (!isNaN(fromDate.getTime())) {
        fromDate.setHours(0, 0, 0, 0);
        searchFilter.createdAt.gte = fromDate;
      }
    }
    if (searchParams.to) {
      const toDate = new Date(searchParams.to);
      if (!isNaN(toDate.getTime())) {
        toDate.setHours(23, 59, 59, 999);
        searchFilter.createdAt.lte = toDate;
      }
    }
  }

  let orderBy: Prisma.OrderOrderByWithRelationInput = { createdAt: "desc" };
  if (sort === "createdAt_asc") orderBy = { createdAt: "asc" };
  else if (sort === "total_desc") orderBy = { total: "desc" };
  else if (sort === "total_asc") orderBy = { total: "asc" };

  const rawStatusParam = searchParams.status ? searchParams.status.trim().toUpperCase() : null;

  // Determine initial status filter if specified; if not specified, tentatively query PENDING (Needs Confirmation)
  let initialStatusWhere: OrderStatus | undefined;
  if (rawStatusParam === "NEEDS_CONFIRMATION") {
    initialStatusWhere = "PENDING";
  } else if (rawStatusParam && rawStatusParam !== "ALL" && (ORDER_STATUSES as readonly string[]).includes(rawStatusParam)) {
    initialStatusWhere = rawStatusParam as OrderStatus;
  } else if (!rawStatusParam) {
    // Default candidate is NEEDS_CONFIRMATION (status = PENDING)
    initialStatusWhere = "PENDING";
  }

  const initialWhere: Prisma.OrderWhereInput = {
    ...searchFilter,
    ...(initialStatusWhere ? { status: initialStatusWhere } : {}),
  };

  // Run groupBy, findMany, and count TOGETHER in a single Promise.all
  const [statusCountsRaw, initialOrders, initialTotal] = await withDbRetry(() =>
    Promise.all([
      prisma.order.groupBy({
        by: ["status"],
        _count: { status: true },
      }),
      prisma.order.findMany({
        where: initialWhere,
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
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.order.count({ where: initialWhere }),
    ])
  );

  let orders = initialOrders;
  let total = initialTotal;

  const counts: Record<string, number> = Object.fromEntries(
    statusCountsRaw.map((s) => [s.status, s._count.status])
  );
  counts["ALL"] = Object.values(counts).reduce((a, b) => a + b, 0);
  counts["NEEDS_CONFIRMATION"] = counts["PENDING"] || 0;

  // If no explicit status was requested and there are NO orders requiring confirmation,
  // the default is ALL orders, so fetch all orders.
  if (!rawStatusParam) {
    const hasOrdersRequiringConfirmation = (counts["NEEDS_CONFIRMATION"] || 0) > 0;
    if (!hasOrdersRequiringConfirmation) {
      // Fetch all orders
      const allWhere: Prisma.OrderWhereInput = { ...searchFilter };
      const [allOrders, allTotal] = await withDbRetry(() =>
        Promise.all([
          prisma.order.findMany({
            where: allWhere,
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
            orderBy,
            skip: (page - 1) * limit,
            take: limit,
          }),
          prisma.order.count({ where: allWhere }),
        ])
      );
      orders = allOrders;
      total = allTotal;
    }
  }

  const now = Date.now();
  const enrichedOrders: EnrichedOrder[] = orders.map((order) => {
    const shippingFeeMissing = order.shippingFee === null || order.shippingFee === undefined;
    const amountDue = order.total + (order.shippingFee ?? 0) - (order.discount ?? 0);
    const isPendingLong =
      order.status === "PENDING" && now - new Date(order.createdAt).getTime() > 30 * 60 * 1000;
    const firstItem = order.items[0];
    const itemsPreview = firstItem
      ? `${firstItem.quantity}× ${firstItem.name}${order.items.length > 1 ? ` +${order.items.length - 1} more` : ""}`
      : "No items";

    return {
      id: order.id,
      locale: order.locale === "ar" ? "ar" : "en",
      orderNumber: order.orderNumber,
      status: order.status as OrderStatus,
      confirmationStatus: order.confirmationStatus as "NOT_CONTACTED" | "NO_ANSWER" | "CONFIRMED",
      paymentStatus: order.paymentStatus as "PENDING" | "COLLECTED",
      firstName: order.firstName,
      lastName: order.lastName,
      email: order.email,
      phone: order.phone,
      governorate: order.governorate,
      city: order.city,
      address: order.address,
      subtotal: order.subtotal,
      discount: order.discount,
      total: order.total,
      shippingFee: order.shippingFee,
      amountDue,
      shippingFeeMissing,
      isPendingLong,
      itemsCount: order._count.items,
      itemsPreview,
      items: order.items,
      createdAt: order.createdAt.toISOString(),
    };
  });

  const totalPages = Math.ceil(total / limit) || 1;

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("admin.orders.title")}
        description={t("admin.orders.subtitle")}
        breadcrumbs={[
          { label: t("admin.nav.dashboard"), href: "/admin" },
          { label: t("admin.nav.orders") },
        ]}
      />

      <OrderFilters statusCounts={counts} totalOrders={total} />

      <OrdersTable
        orders={enrichedOrders}
        page={page}
        limit={limit}
        total={total}
        totalPages={totalPages}
      />
    </div>
  );
}
