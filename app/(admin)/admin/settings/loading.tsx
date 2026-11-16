export default function AdminSettingsLoading() {
  return (
    <div className="space-y-6 animate-pulse" aria-busy="true" aria-live="polite">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <div className="h-8 w-48 rounded-xl bg-blush/40" />
          <div className="h-4 w-64 rounded bg-blush/25" />
        </div>
        <div className="h-10 w-32 rounded-xl bg-blush/40" />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-line bg-surface p-6 shadow-luxury space-y-4 lg:col-span-2">
          <div className="h-6 w-36 rounded bg-blush/30" />
          <div className="space-y-3">
            <div className="h-10 w-full rounded-xl bg-blush/15" />
            <div className="h-10 w-full rounded-xl bg-blush/15" />
            <div className="h-24 w-full rounded-xl bg-blush/15" />
          </div>
        </div>
        <div className="rounded-2xl border border-line bg-surface p-6 shadow-luxury space-y-4">
          <div className="h-6 w-32 rounded bg-blush/30" />
          <div className="h-40 w-full rounded-2xl bg-blush/20" />
        </div>
      </div>
    </div>
  );
}
