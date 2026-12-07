"use client";

import { History } from "lucide-react";
import { formatStoreDateTime } from "@/lib/time";
import type { OrderEvent } from "./types";

export function OrderTimelineCard({ events }: { events: OrderEvent[] }) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-6 shadow-luxury-sm space-y-4">
      <h3 className="font-sans text-base font-semibold text-primary flex items-center gap-2">
        <History className="h-5 w-5" />
        Order Event Timeline ({events.length})
      </h3>

      <div className="relative ps-6 space-y-6 before:absolute before:start-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-line">
        {events.map((evt) => (
          <div key={evt.id} className="relative group text-xs md:text-sm">
            {/* rtl-allow: timeline bullet aligns with start-2 track */}
            <span className="absolute -left-6 top-1.5 h-3.5 w-3.5 rounded-full border-2 border-surface bg-primary" />
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="font-semibold text-ink">{evt.message}</span>
              <span className="text-[11px] text-muted font-mono">
                {formatStoreDateTime(evt.createdAt)}
              </span>
            </div>
            {evt.actorEmail && (
              <p className="text-[11px] text-muted mt-0.5">By {evt.actorEmail}</p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
