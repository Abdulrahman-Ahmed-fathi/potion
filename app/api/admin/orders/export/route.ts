import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { formatStoreDateTime } from "@/lib/time";
import { ORDER_STATUSES, type OrderStatus } from "@/lib/validations";
import { escapeCsvField } from "@/lib/csv";
import { logActivity } from "@/lib/activity-log";

export const dynamic = "force-dynamic";

const querySchema = z.object({
  status: z.string().optional(),
  q: z.string().optional(),
  search: z.string().optional(),
  from: z.string().optional(),
  to: z.string().optional(),
  governorate: z.string().optional(),
});

export async function GET(request: NextRequest) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;
  const adminUser = guard.user;

  try {
    const rawParams = Object.fromEntries(request.nextUrl.searchParams.entries());
    const parsed = querySchema.safeParse(rawParams);
    if (!parsed.success) {
      return NextResponse.json({ error: "INVALID_PARAMETERS" }, { status: 400 });
    }

    const { status: rawStatus, q, search, from, to, governorate } = parsed.data;
    const searchTerm = (q || search || "").trim();

    const where: Prisma.OrderWhereInput = {};

    const statusParam = (rawStatus || "").trim().toUpperCase();
    if (statusParam && statusParam !== "ALL") {
      if (statusParam === "NEEDS_CONFIRMATION") {
        where.status = "PENDING";
      } else if ((ORDER_STATUSES as readonly string[]).includes(statusParam)) {
        where.status = statusParam as OrderStatus;
      }
    }

    if (searchTerm) {
      where.OR = [
        { orderNumber: { contains: searchTerm, mode: "insensitive" } },
        { firstName: { contains: searchTerm, mode: "insensitive" } },
        { lastName: { contains: searchTerm, mode: "insensitive" } },
        { phone: { contains: searchTerm, mode: "insensitive" } },
      ];
    }

    if (governorate && governorate.trim() && governorate.toLowerCase() !== "all") {
      where.governorate = { equals: governorate.trim(), mode: "insensitive" };
    }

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

    const orders = await prisma.order.findMany({
      where,
      include: {
        items: {
          select: { name: true, size: true, quantity: true, price: true },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 2000, // Safe bounded export
    });

    const headers = [
      "Order Number",
      "Created At (Egypt)",
      "Status",
      "Confirmation Status",
      "Payment Status",
      "Customer Name",
      "Phone",
      "Email",
      "Governorate",
      "City",
      "Address",
      "Subtotal (EGP)",
      "Discount (EGP)",
      "Shipping Fee (EGP)",
      "Amount Due (EGP)",
      "Items Count",
      "Items Summary",
      "Customer Notes",
      "Admin Note",
    ];

    const rows = orders.map((o) => {
      const itemsSummary = o.items
        .map((i) => `${i.quantity}x ${i.name}${i.size ? ` (${i.size})` : ""}`)
        .join("; ");
      const amountDue = o.total + (o.shippingFee ?? 0) - (o.discount ?? 0);
      const fullName = `${o.firstName} ${o.lastName}`.trim();

      return [
        escapeCsvField(o.orderNumber),
        escapeCsvField(formatStoreDateTime(o.createdAt)),
        escapeCsvField(o.status),
        escapeCsvField(o.confirmationStatus),
        escapeCsvField(o.paymentStatus),
        escapeCsvField(fullName),
        escapeCsvField(o.phone),
        escapeCsvField(o.email),
        escapeCsvField(o.governorate),
        escapeCsvField(o.city),
        escapeCsvField(o.address),
        escapeCsvField(o.subtotal.toFixed(2)),
        escapeCsvField(o.discount.toFixed(2)),
        escapeCsvField(o.shippingFee !== null ? o.shippingFee.toFixed(2) : "Not Set"),
        escapeCsvField(amountDue.toFixed(2)),
        escapeCsvField(o.items.length),
        escapeCsvField(itemsSummary),
        escapeCsvField(o.notes || ""),
        escapeCsvField(o.adminNote || ""),
      ].join(",");
    });

    // UTF-8 BOM (\uFEFF) ensures Excel opens UTF-8 Arabic correctly
    const csvContent = "\uFEFF" + [headers.join(","), ...rows].join("\r\n");

    const dateStr = new Date().toISOString().slice(0, 10);
    await logActivity({
      actorId: adminUser.id,
      actorEmail: adminUser.email,
      action: "ORDERS_EXPORTED",
      entityType: "Order",
      summary: `Exported ${orders.length} order(s) to CSV`,
      meta: { count: orders.length },
    });
    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="potion-orders-${dateStr}.csv"`,
      },
    });
  } catch (error) {
    console.error("CSV export failed:", error);
    return NextResponse.json({ error: "ORDER_EXPORT_FAILED" }, { status: 500 });
  }
}
