export default function AdminBrandsLoading() {
  return (
    <div className="space-y-6 pb-20 animate-pulse">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="h-8 w-40 rounded-lg bg-cream-dark/40" />
          <div className="mt-2 h-4 w-64 rounded bg-cream-dark/30" />
        </div>
        <div className="h-10 w-28 rounded-lg bg-cream-dark/40" />
      </div>

      <div className="rounded-2xl border border-cream-dark bg-white p-6 shadow-luxury">
        <div className="space-y-4">
          <div className="h-10 w-full rounded bg-cream-dark/20" />
          <div className="h-12 w-full rounded bg-cream-dark/15" />
          <div className="h-12 w-full rounded bg-cream-dark/15" />
          <div className="h-12 w-full rounded bg-cream-dark/15" />
        </div>
      </div>
    </div>
  );
}

