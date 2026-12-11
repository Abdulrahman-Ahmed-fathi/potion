import { requireAdminPage } from "@/lib/admin-auth";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { withDbRetry } from "@/lib/db-retry";
import { getSiteSettings } from "@/lib/data";
import {
  OrderDetailClient,
  type OrderDetail,
} from "@/components/admin/orders/OrderDetailClient";
import type { OrderStatus } from "@/lib/validations";

export const dynamic = "force-dynamic";

interface AdminOrderDetailPageProps {
  params: { id: string };
}

export default async function AdminOrderDetailPage({
  params,
}: AdminOrderDetailPageProps) {
  await requireAdminPage();
  const order = await withDbRetry(() =>
    prisma.order.findUnique({
      where: { id: params.id },
      include: {
        items: {
          include: {
            product: {
              select: { id: true, name: true, imageUrl: true, slug: true },
            },
          },
        },
        events: {
          orderBy: { createdAt: "desc" },
        },
      },
    })
  );

  if (!order) {
    notFound();
  }

  // Load customer history count, suggested shipping rate, and site settings in parallel
  const [previousOrdersCount, shippingRate, settings] = await withDbRetry(() =>
    Promise.all([
      prisma.order.count({
        where: { phone: order.phone, id: { not: order.id } },
      }),
      prisma.shippingRate.findUnique({
        where: { governorate: order.governorate },
      }),
      getSiteSettings(),
    ])
  );

  const amountDue = order.total + (order.shippingFee ?? 0) - (order.discount ?? 0);
  const shippingFeeMissing = order.shippingFee === null || order.shippingFee === undefined;

  const orderDetail: OrderDetail = {
    id: order.id,
    locale: order.locale === "ar" ? "ar" : "en",
    orderNumber: order.orderNumber,
    status: order.status as OrderStatus,
    confirmationStatus: order.confirmationStatus,
    paymentStatus: order.paymentStatus,
    paymentCollectedAt: order.paymentCollectedAt
      ? order.paymentCollectedAt.toISOString()
      : null,
    paymentCollectedAmount: order.paymentCollectedAmount,
    confirmedAt: order.confirmedAt ? order.confirmedAt.toISOString() : null,
    adminNote: order.adminNote,
    lastEmailStatus: order.lastEmailStatus,
    courierName: order.courierName,
    trackingNumber: order.trackingNumber,
    shippedAt: order.shippedAt ? order.shippedAt.toISOString() : null,
    firstName: order.firstName,
    lastName: order.lastName,
    email: order.email,
    phone: order.phone,
    address: order.address,
    city: order.city,
    governorate: order.governorate,
    notes: order.notes,
    subtotal: order.subtotal,
    discount: order.discount,
    total: order.total,
    shippingFee: order.shippingFee,
    amountDue,
    shippingFeeMissing,
    previousOrdersCount,
    suggestedShippingFee: shippingRate?.isActive ? shippingRate.fee : null,
    createdAt: order.createdAt.toISOString(),
    items: order.items.map((item) => ({
      id: item.id,
      name: item.name,
      size: item.size,
      quantity: item.quantity,
      price: item.price,
      bundleItemsSnapshot: item.bundleItemsSnapshot,
      product: item.product || undefined,
    })),
    events: order.events.map((e) => ({
      id: e.id,
      type: e.type,
      message: e.message,
      meta: e.meta,
      actorEmail: e.actorEmail,
      createdAt: e.createdAt.toISOString(),
    })),
  };

  return (
    <OrderDetailClient
      initialOrder={orderDetail}
      enableDeliverySheet={settings.enableDeliverySheet ?? false}
    />
  );
}
