export default function AdminShippingLoading() {
  return (
    <div className="space-y-6 animate-pulse" aria-busy="true" aria-live="polite">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <div className="h-8 w-48 rounded-xl bg-blush/40" />
          <div className="h-4 w-64 rounded bg-blush/25" />
        </div>
        <div className="h-10 w-28 rounded-xl bg-blush/40" />
      </div>

      <div className="rounded-2xl border border-line bg-surface p-6 shadow-luxury">
        <div className="space-y-3">
          <div className="h-8 w-full rounded-lg bg-blush/20" />
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="flex items-center justify-between h-12 w-full rounded-xl bg-blush/10 px-4">
              <div className="h-4 w-32 rounded bg-blush/30" />
              <div className="h-8 w-24 rounded-lg bg-blush/20" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
