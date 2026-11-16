export default function AdminOrdersLoading() {
  return (
    <div className="space-y-6 animate-pulse" aria-busy="true" aria-live="polite">
      {/* Page Header skeleton */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <div className="h-8 w-44 rounded-xl bg-blush/40" />
          <div className="h-4 w-64 rounded bg-blush/25" />
        </div>
        <div className="flex gap-2">
          <div className="h-10 w-28 rounded-xl bg-blush/30" />
          <div className="h-10 w-28 rounded-xl bg-blush/30" />
        </div>
      </div>

      {/* Status tabs skeleton */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {Array.from({ length: 7 }).map((_, i) => (
          <div key={i} className="h-9 w-24 shrink-0 rounded-xl bg-blush/25" />
        ))}
      </div>

      {/* Filter bar skeleton */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="h-10 flex-1 rounded-xl bg-blush/20" />
        <div className="h-10 w-36 rounded-xl bg-blush/20" />
        <div className="h-10 w-36 rounded-xl bg-blush/20" />
      </div>

      {/* Table skeleton */}
      <div className="rounded-2xl border border-line bg-surface p-6 shadow-luxury">
        <div className="space-y-3">
          <div className="h-8 w-full rounded-lg bg-blush/20" />
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-14 w-full rounded-xl bg-blush/10" />
          ))}
        </div>
      </div>
    </div>
  );
}
