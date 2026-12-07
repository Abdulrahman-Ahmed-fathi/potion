import Link from "next/link";
import { History } from "lucide-react";
import { formatStoreDateTime } from "@/lib/time";

export interface ProductStockEventRow {
  id: string;
  delta: number;
  reason: string;
  orderId: string | null;
  actorEmail: string | null;
  createdAt: string;
  variantSize?: string | null;
}

const REASON_LABELS: Record<string, string> = {
  MANUAL_EDIT: "Manual Edit",
  ORDER_RESERVE: "Order Reserved",
  ORDER_CANCEL: "Order Cancelled",
  ORDER_REOPEN: "Order Reopened",
  CSV_IMPORT: "CSV Import",
};

export function ProductStockHistoryCard({
  events,
}: {
  events: ProductStockEventRow[];
}) {
  return (
    <div className="rounded-xl border border-black/10 bg-white p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <History className="h-4 w-4 text-primary" />
          <h3 className="text-sm font-bold text-ink">Stock History</h3>
        </div>
        <span className="text-xs text-black/50">{events.length} recent event(s)</span>
      </div>

      {events.length === 0 ? (
        <p className="text-xs text-black/50">
          No stock events recorded for this product yet.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-black/10 text-start text-black/50">
                <th className="py-2 text-start font-medium">When (Egypt)</th>
                <th className="py-2 text-start font-medium">Variant</th>
                <th className="py-2 text-start font-medium">Change</th>
                <th className="py-2 text-start font-medium">Reason</th>
                <th className="py-2 text-start font-medium">Actor / Order</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/5">
              {events.map((ev) => (
                <tr key={ev.id}>
                  <td className="py-2 text-black/70 whitespace-nowrap">
                    {formatStoreDateTime(ev.createdAt)}
                  </td>
                  <td className="py-2 font-medium text-ink">
                    {ev.variantSize || "—"}
                  </td>
                  <td className="py-2 font-mono font-bold">
                    <span
                      className={
                        ev.delta > 0
                          ? "rounded bg-emerald-100 px-1.5 py-0.5 text-emerald-800"
                          : "rounded bg-red-100 px-1.5 py-0.5 text-red-700"
                      }
                    >
                      {ev.delta > 0 ? `+${ev.delta}` : ev.delta}
                    </span>
                  </td>
                  <td className="py-2 text-ink">
                    {REASON_LABELS[ev.reason] || ev.reason}
                  </td>
                  <td className="py-2 text-black/60">
                    {ev.orderId ? (
                      <Link
                        href={`/admin/orders/${ev.orderId}`}
                        className="text-primary hover:underline font-medium"
                      >
                        Order #{ev.orderId.slice(-6)}
                      </Link>
                    ) : (
                      ev.actorEmail || "System"
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
