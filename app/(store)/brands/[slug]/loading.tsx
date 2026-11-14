export default function BrandDetailLoading() {
  return (
    <div className="mx-auto max-w-container px-4 py-8 md:py-12 lg:px-8">
      <div className="mb-6 h-4 w-40 rounded bg-cream-dark/60 skeleton animate-pulse" />
      <div className="mb-12 h-44 rounded-3xl bg-cream-dark/40 skeleton animate-pulse" />
      <div className="grid grid-cols-2 gap-5 md:grid-cols-3 md:gap-6 xl:grid-cols-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="space-y-3">
            <div className="aspect-[3/4] rounded-2xl bg-cream-dark/60 skeleton animate-pulse" />
            <div className="h-4 w-3/4 rounded bg-cream-dark/60 skeleton animate-pulse" />
            <div className="h-4 w-1/3 rounded bg-cream-dark/60 skeleton animate-pulse" />
          </div>
        ))}
      </div>
    </div>
  );
}
