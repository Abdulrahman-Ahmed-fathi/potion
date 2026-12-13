export default function AdminCategoriesLoading() {
  return (
    <div className="space-y-6 animate-pulse" aria-busy="true" aria-live="polite">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <div className="h-8 w-40 rounded-xl bg-blush/40" />
          <div className="h-4 w-52 rounded bg-blush/25" />
        </div>
        <div className="h-10 w-32 rounded-xl bg-blush/40" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-32 rounded-2xl border border-line bg-surface p-5 shadow-luxury-sm">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-xl bg-blush/30" />
              <div className="space-y-2 flex-1">
                <div className="h-4 w-28 rounded bg-blush/40" />
                <div className="h-3 w-16 rounded bg-blush/20" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
