import { prisma } from "@/lib/prisma";
import { withDbRetry } from "@/lib/db-retry";
import { Prisma } from "@prisma/client";
import { PageHeader } from "@/components/admin/PageHeader";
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
  const page = Math.max(1, Number(searchParams.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(searchParams.limit) || 20));
  const searchTerm = (searchParams.q || searchParams.search || "").trim();
  const gov = searchParams.governorate?.trim();
  const sort = searchParams.sort || "createdAt_desc";

  // First fetch status counts across all orders
  const statusCountsRaw = await withDbRetry(() =>
    prisma.order.groupBy({
      by: ["status"],
      _count: { status: true },
    })
  );

  const counts: Record<string, number> = Object.fromEntries(
    statusCountsRaw.map((s) => [s.status, s._count.status])
  );
  counts["ALL"] = Object.values(counts).reduce((a, b) => a + b, 0);
  counts["NEEDS_CONFIRMATION"] = counts["PENDING"] || 0;

  // Determine effective status:
  // "All Orders" is the default setting when opening the page, UNLESS there are orders requiring confirmation.
  const hasOrdersRequiringConfirmation = (counts["NEEDS_CONFIRMATION"] || 0) > 0;
  const defaultStatus = hasOrdersRequiringConfirmation ? "NEEDS_CONFIRMATION" : "ALL";
  const rawStatus = (searchParams.status ? searchParams.status.trim().toUpperCase() : defaultStatus);

  const where: Prisma.OrderWhereInput = {};

  // Status filtering:
  if (rawStatus === "NEEDS_CONFIRMATION") {
    where.status = "PENDING";
  } else if (rawStatus !== "ALL" && (ORDER_STATUSES as readonly string[]).includes(rawStatus)) {
    where.status = rawStatus as OrderStatus;
  }

  // Search by orderNumber, customer name, phone
  if (searchTerm) {
    where.OR = [
      { orderNumber: { contains: searchTerm, mode: "insensitive" } },
      { firstName: { contains: searchTerm, mode: "insensitive" } },
      { lastName: { contains: searchTerm, mode: "insensitive" } },
      { phone: { contains: searchTerm, mode: "insensitive" } },
    ];
  }

  // Governorate
  if (gov && gov.toLowerCase() !== "all") {
    where.governorate = { equals: gov, mode: "insensitive" };
  }

  // Date range
  if (searchParams.from || searchParams.to) {
    where.createdAt = {};
    if (searchParams.from) {
      const fromDate = new Date(searchParams.from);
      if (!isNaN(fromDate.getTime())) {
        fromDate.setHours(0, 0, 0, 0);
        where.createdAt.gte = fromDate;
      }
    }
    if (searchParams.to) {
      const toDate = new Date(searchParams.to);
      if (!isNaN(toDate.getTime())) {
        toDate.setHours(23, 59, 59, 999);
        where.createdAt.lte = toDate;
      }
    }
  }

  let orderBy: Prisma.OrderOrderByWithRelationInput = { createdAt: "desc" };
  if (sort === "createdAt_asc") orderBy = { createdAt: "asc" };
  else if (sort === "total_desc") orderBy = { total: "desc" };
  else if (sort === "total_asc") orderBy = { total: "asc" };

  const [orders, total] = await withDbRetry(() =>
    Promise.all([
      prisma.order.findMany({
        where,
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
      prisma.order.count({ where }),
    ])
  );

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
        title="Orders"
        description="Manage customer orders, track confirmation and process cash on delivery."
        breadcrumbs={[
          { label: "Dashboard", href: "/admin" },
          { label: "Orders" },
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
