export default function AdminProductsLoading() {
  return (
    <div className="space-y-6 animate-pulse" aria-busy="true" aria-live="polite">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <div className="h-8 w-44 rounded-xl bg-blush/40" />
          <div className="h-4 w-56 rounded bg-blush/25" />
        </div>
        <div className="h-10 w-36 rounded-xl bg-blush/40" />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="h-10 flex-1 rounded-xl bg-blush/20" />
        <div className="h-10 w-36 rounded-xl bg-blush/20" />
      </div>

      <div className="rounded-2xl border border-line bg-surface p-6 shadow-luxury">
        <div className="space-y-3">
          <div className="h-8 w-full rounded-lg bg-blush/20" />
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-center gap-4 h-16 w-full rounded-xl bg-blush/10 p-3">
              <div className="h-10 w-10 rounded-lg bg-blush/30" />
              <div className="space-y-1.5 flex-1">
                <div className="h-4 w-48 rounded bg-blush/30" />
                <div className="h-3 w-24 rounded bg-blush/20" />
              </div>
              <div className="h-6 w-16 rounded bg-blush/20" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
