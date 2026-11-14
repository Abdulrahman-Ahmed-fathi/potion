export default function ProductsLoading() {
  return (
    <div className="mx-auto max-w-container px-4 py-8 md:py-12 lg:px-8">
      <div className="mb-6 h-4 w-32 rounded bg-cream-dark/60 skeleton animate-pulse" />
      <div className="mb-8 md:mb-10 space-y-2">
        <div className="h-10 w-64 rounded bg-cream-dark/60 skeleton animate-pulse" />
        <div className="h-4 w-96 max-w-full rounded bg-cream-dark/60 skeleton animate-pulse" />
      </div>
      <div className="flex flex-col gap-8 md:flex-row">
        <div className="hidden md:block w-64 shrink-0 rounded-2xl border border-cream-dark/60 bg-cream/40 p-6 space-y-6">
          <div className="h-4 w-24 rounded bg-cream-dark/60 skeleton animate-pulse" />
          <div className="space-y-3">
            <div className="h-4 w-full rounded bg-cream-dark/60 skeleton animate-pulse" />
            <div className="h-4 w-3/4 rounded bg-cream-dark/60 skeleton animate-pulse" />
            <div className="h-4 w-4/5 rounded bg-cream-dark/60 skeleton animate-pulse" />
          </div>
        </div>
        <div className="flex-1">
          <div className="grid grid-cols-2 gap-5 md:grid-cols-3 md:gap-6 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="space-y-3">
                <div className="aspect-[3/4] rounded-2xl bg-cream-dark/60 skeleton animate-pulse" />
                <div className="h-4 w-3/4 rounded bg-cream-dark/60 skeleton animate-pulse" />
                <div className="h-4 w-1/3 rounded bg-cream-dark/60 skeleton animate-pulse" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
