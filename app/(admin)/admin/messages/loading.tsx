export default function AdminMessagesLoading() {
  return (
    <div className="space-y-6 animate-pulse" aria-busy="true" aria-live="polite">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <div className="h-8 w-44 rounded-xl bg-blush/40" />
          <div className="h-4 w-60 rounded bg-blush/25" />
        </div>
      </div>

      <div className="space-y-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="rounded-2xl border border-line bg-surface p-5 shadow-luxury-sm space-y-3">
            <div className="flex items-center justify-between">
              <div className="h-4 w-36 rounded bg-blush/40" />
              <div className="h-3 w-20 rounded bg-blush/20" />
            </div>
            <div className="h-4 w-full rounded bg-blush/20" />
            <div className="h-4 w-3/4 rounded bg-blush/15" />
          </div>
        ))}
      </div>
    </div>
  );
}
