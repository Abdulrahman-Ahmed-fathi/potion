import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { withDbRetry, is503Error } from "@/lib/db-retry";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { ORDER_STATUSES, type OrderStatus } from "@/lib/validations";
import { buildPhoneSearchVariants } from "@/lib/orders-helpers";
import { createServerTiming } from "@/lib/server-timing";

export const dynamic = "force-dynamic";

const querySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: z.string().optional(),
  q: z.string().optional(),
  search: z.string().optional(), // alias
  from: z.string().optional(),
  to: z.string().optional(),
  governorate: z.string().optional(),
  sort: z.enum(["createdAt_desc", "createdAt_asc", "total_desc", "total_asc"]).default("createdAt_desc"),
});

export async function GET(request: NextRequest) {
  const timing = createServerTiming();
  const guard = await timing.time("auth", () => requireAdmin());
  if (!guard.ok) return guard.response;

  try {
    const rawParams = Object.fromEntries(request.nextUrl.searchParams.entries());
    const parsed = querySchema.safeParse(rawParams);
    if (!parsed.success) {
      return NextResponse.json({ error: "INVALID_QUERY_PARAMETERS", details: parsed.error.flatten() }, { status: 400 });
    }

    const { page, limit, status: rawStatus, q, search, from, to, governorate, sort } = parsed.data;
    const searchTerm = (q || search || "").trim();

    const where: Prisma.OrderWhereInput = {};

    // Status filter
    const statusParam = (rawStatus || "").trim().toUpperCase();
    if (statusParam && statusParam !== "ALL") {
      if (statusParam === "NEEDS_CONFIRMATION") {
        where.status = "PENDING";
      } else if ((ORDER_STATUSES as readonly string[]).includes(statusParam)) {
        where.status = statusParam as OrderStatus;
      }
    }

    // Search filter (order number, first/last name, normalized Egyptian phone)
    if (searchTerm) {
      const phoneVariants = buildPhoneSearchVariants(searchTerm);
      where.OR = [
        { orderNumber: { contains: searchTerm, mode: "insensitive" } },
        { firstName: { contains: searchTerm, mode: "insensitive" } },
        { lastName: { contains: searchTerm, mode: "insensitive" } },
        { phone: { contains: searchTerm, mode: "insensitive" } },
        ...phoneVariants.map((variant) => ({
          phone: { contains: variant, mode: "insensitive" as const },
        })),
      ];
    }

    // Governorate filter
    if (governorate && governorate.trim() && governorate.toLowerCase() !== "all") {
      where.governorate = { equals: governorate.trim(), mode: "insensitive" };
    }

    // Date range filter
    if (from || to) {
      where.createdAt = {};
      if (from) {
        const fromDate = new Date(from);
        if (!isNaN(fromDate.getTime())) {
          fromDate.setHours(0, 0, 0, 0);
          where.createdAt.gte = fromDate;
        }
      }
      if (to) {
        const toDate = new Date(to);
        if (!isNaN(toDate.getTime())) {
          toDate.setHours(23, 59, 59, 999);
          where.createdAt.lte = toDate;
        }
      }
    }

    // Sort order
    let orderBy: Prisma.OrderOrderByWithRelationInput = { createdAt: "desc" };
    if (sort === "createdAt_asc") orderBy = { createdAt: "asc" };
    else if (sort === "total_desc") orderBy = { total: "desc" };
    else if (sort === "total_asc") orderBy = { total: "asc" };

    const [orders, total, statusCountsRaw] = await timing.time("db", () =>
      withDbRetry(() =>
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
          prisma.order.groupBy({
            by: ["status"],
            _count: { status: true },
          }),
        ])
      )
    );

    const counts: Record<string, number> = Object.fromEntries(
      statusCountsRaw.map((s) => [s.status, s._count.status])
    );
    counts["ALL"] = Object.values(counts).reduce((a, b) => a + b, 0);
    // Needs confirmation count is pending
    counts["NEEDS_CONFIRMATION"] = counts["PENDING"] || 0;

    const now = Date.now();
    const enrichedOrders = orders.map((order) => {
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
        status: order.status,
        confirmationStatus: order.confirmationStatus,
        paymentStatus: order.paymentStatus,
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

    const response = NextResponse.json({
      orders: enrichedOrders,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
      statusCounts: counts,
    });
    response.headers.set("Server-Timing", timing.header());
    return response;
  } catch (error) {
    if (is503Error(error)) {
      return NextResponse.json({ error: "DATABASE_UNAVAILABLE" }, { status: 503 });
    }
    console.error("Failed to fetch orders:", error);
    return NextResponse.json({ error: "ORDERS_FETCH_FAILED" }, { status: 500 });
  }
}
