"use client";

import Image from "next/image";
import { Package } from "lucide-react";
import { formatPrice } from "@/lib/utils";
import { parseBundleSnapshot } from "@/lib/bundle";
import type { OrderDetailItem } from "./types";

export function OrderItemsCard({ items }: { items: OrderDetailItem[] }) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-6 shadow-luxury-sm space-y-4">
      <h3 className="font-sans text-base font-semibold text-primary flex items-center gap-2">
        <Package className="h-5 w-5" />
        Products Ordered ({items.length})
      </h3>

      <div className="divide-y divide-line">
        {items.map((item) => {
          const bundleSnapshot = parseBundleSnapshot(item.bundleItemsSnapshot);

          return (
            <div key={item.id} className="py-4 first:pt-0 last:pb-0 space-y-2">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  {item.product?.imageUrl ? (
                    <div className="relative h-14 w-14 overflow-hidden rounded-xl border border-line shrink-0">
                      <Image
                        src={item.product.imageUrl}
                        alt={item.name}
                        fill
                        className="object-cover"
                      />
                    </div>
                  ) : (
                    <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-canvas border border-line text-muted shrink-0">
                      <Package className="h-6 w-6" />
                    </div>
                  )}
                  <div>
                    <p className="font-semibold text-ink text-sm md:text-base">{item.name}</p>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted mt-0.5">
                      {item.size && (
                        <span className="rounded bg-canvas px-1.5 py-0.5 border border-line">
                          Size: {item.size}
                        </span>
                      )}
                      <span>Qty: {item.quantity}</span>
                      <span>×</span>
                      <span>{formatPrice(item.price)}</span>
                    </div>
                  </div>
                </div>

                <div className="text-end">
                  <p className="font-bold text-ink text-sm md:text-base">
                    {formatPrice(item.price * item.quantity)}
                  </p>
                </div>
              </div>

              {bundleSnapshot && (
                <div className="ms-17 rounded-xl bg-canvas p-3 border border-line/60 space-y-1.5 text-xs">
                  <p className="font-semibold text-primary text-[11px] uppercase tracking-wider">
                    Bundle Components:
                  </p>
                  <div className="space-y-1">
                    {bundleSnapshot.map((comp, idx) => (
                      <div key={idx} className="flex justify-between text-muted">
                        <span>
                          {comp.quantity}× {comp.name} {comp.size ? `(${comp.size})` : ""}
                        </span>
                        <span>{formatPrice(comp.effectiveUnitPrice)} ea</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
