import { notFound } from "next/navigation";
import { requireAdminPage } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { withDbRetry } from "@/lib/db-retry";
import { getSiteSettings } from "@/lib/data";
import { BRAND_NAME } from "@/lib/brand";
import { formatPrice } from "@/lib/utils";
import { formatStoreDateTime } from "@/lib/time";
import { DeliverySlipPrintButton } from "@/components/admin/orders/DeliverySlipPrintButton";
import { getAdminTranslator } from "@/lib/admin-i18n";

export const dynamic = "force-dynamic";

export default async function AdminOrderSlipPage({
  params,
}: {
  params: { id: string };
}) {
  const adminUser = await requireAdminPage();
  const t = getAdminTranslator(adminUser.locale);

  const [settings, order] = await withDbRetry(() =>
    Promise.all([
      getSiteSettings(),
      prisma.order.findUnique({
        where: { id: params.id },
        include: {
          items: {
            select: {
              id: true,
              name: true,
              size: true,
              quantity: true,
            },
          },
        },
      }),
    ])
  );

  if (!settings.enableDeliverySheet || !order) {
    notFound();
  }

  const amountDue = order.total + (order.shippingFee ?? 0) - (order.discount ?? 0);
  const storeName = settings.storeName?.trim() || BRAND_NAME;

  return (
    <div className="mx-auto max-w-[148mm] space-y-4 bg-white p-6 text-ink print:max-w-none print:p-0">
      <style>{`@page { size: A5; margin: 10mm; }`}</style>

      <div className="flex items-center justify-between border-b border-line pb-3 print:hidden">
        <span className="text-xs text-muted">{t("admin.crud.deliverySheet")}</span>
        <DeliverySlipPrintButton />
      </div>

      <div className="flex items-start justify-between border-b-2 border-ink pb-3">
        <div>
          <h1 className="text-xl font-bold text-ink text-heading-tight">{storeName}</h1>
          <p className="text-xs text-muted">{t("admin.crud.deliverySheetSubtitle")}</p>
        </div>
        <div className="text-end">
          <p className="font-mono text-base font-bold text-ink" dir="ltr">
            #{order.orderNumber}
          </p>
          <p className="text-muted text-caption">{formatStoreDateTime(order.createdAt)}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 border-b border-line pb-3 text-xs">
        <div>
          <p className="font-semibold text-muted text-badge">{t("admin.crud.customer")}</p>
          <p className="mt-1 text-sm font-bold text-ink">
            {order.firstName} {order.lastName}
          </p>
          <p className="mt-0.5 font-mono font-semibold text-ink" dir="ltr">
            {order.phone}
          </p>
        </div>
        <div>
          <p className="font-semibold text-muted text-badge">{t("admin.crud.deliveryAddress")}</p>
          <p className="mt-1 font-medium text-ink">{order.address}</p>
          <p className="text-muted">
            {order.city}, {order.governorate}
          </p>
        </div>
      </div>

      <div className="border-b border-line pb-3">
        <p className="mb-2 text-xs font-semibold text-muted text-badge">
          {t("admin.crud.itemsCount", { count: order.items.reduce((acc, i) => acc + i.quantity, 0) })}
        </p>
        <ul className="space-y-1 text-xs">
          {order.items.map((item) => (
            <li key={item.id} className="flex justify-between">
              <span className="font-medium text-ink">
                {item.quantity}× {item.name}
                {item.size ? ` (${item.size})` : ""}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="flex items-center justify-between rounded-lg border-2 border-ink bg-canvas p-3">
        <span className="text-xs font-bold text-ink text-badge">{t("admin.crud.amountDueOnDelivery")}</span>
        <span className="text-lg font-extrabold text-ink">{formatPrice(amountDue)}</span>
      </div>

      <div className="rounded-lg border border-dashed border-line p-3 text-xs">
        <p className="font-semibold text-muted text-badge">{t("admin.crud.deliveryNotes")}</p>
        <p className="mt-1 min-h-[28px] whitespace-pre-wrap text-ink">
          {order.notes || "—"}
        </p>
      </div>
    </div>
  );
}
