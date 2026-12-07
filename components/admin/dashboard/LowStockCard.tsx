import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import type { LowStockProductItem } from "@/lib/products-helpers";

interface LowStockCardProps {
  items: LowStockProductItem[];
}

export function LowStockCard({ items }: LowStockCardProps) {
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-luxury-sm">
      <div className="flex items-center justify-between border-b border-line px-6 py-4 bg-surface">
        <div className="flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 text-amber-600" />
          <h2 className="font-sans text-base font-semibold tracking-wide text-primary">
            Low Stock Alerts
          </h2>
        </div>
        <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
          {items.length}
        </span>
      </div>
      {items.length === 0 ? (
        <div className="px-6 py-6 text-sm text-muted">
          All products are above their low-stock thresholds.
        </div>
      ) : (
        <ul className="divide-y divide-line">
          {items.slice(0, 12).map((item) => (
            <li key={item.id} className="flex items-center justify-between px-6 py-3 text-sm">
              <div>
                <Link
                  href={`/admin/products/${item.id}/edit`}
                  className="font-medium text-ink hover:text-primary hover:underline"
                >
                  {item.name}
                </Link>
                {!item.isActive && (
                  <span className="ms-2 rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-medium text-muted">
                    Draft (hidden)
                  </span>
                )}
                {item.lowVariants.length > 0 && (
                  <p className="text-xs text-muted mt-0.5">
                    {item.lowVariants
                      .map((v) => `${v.size}: ${v.stock}`)
                      .join(" · ")}
                  </p>
                )}
              </div>
              <div className="text-end shrink-0">
                <span className="font-semibold text-amber-700">
                  {item.stock} left
                </span>
                <p className="text-[11px] text-muted">
                  Threshold: {item.lowStockThreshold}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
