export default function ProductDetailLoading() {
  return (
    <div className="mx-auto max-w-container px-4 py-8 md:py-12 lg:px-8">
      <div className="mb-6 h-4 w-48 rounded bg-cream-dark/60 skeleton animate-pulse" />
      <div className="grid gap-10 lg:grid-cols-[1.1fr_1.3fr] lg:gap-14">
        <div>
          <div className="aspect-[3/4] w-full rounded-3xl bg-cream-dark/50 skeleton animate-pulse" />
          <div className="mt-4 flex gap-3">
            <div className="h-20 w-16 rounded-xl bg-cream-dark/50 skeleton animate-pulse" />
            <div className="h-20 w-16 rounded-xl bg-cream-dark/50 skeleton animate-pulse" />
            <div className="h-20 w-16 rounded-xl bg-cream-dark/50 skeleton animate-pulse" />
          </div>
        </div>
        <div className="space-y-6">
          <div className="h-4 w-32 rounded bg-cream-dark/50 skeleton animate-pulse" />
          <div className="h-10 w-3/4 rounded bg-cream-dark/50 skeleton animate-pulse" />
          <div className="h-4 w-1/3 rounded bg-cream-dark/50 skeleton animate-pulse" />
          <div className="h-16 w-full rounded-2xl bg-cream-dark/40 skeleton animate-pulse" />
          <div className="h-24 w-full rounded-xl bg-cream-dark/30 skeleton animate-pulse" />
          <div className="h-12 w-full rounded-xl bg-cream-dark/50 skeleton animate-pulse" />
        </div>
      </div>
    </div>
  );
}
