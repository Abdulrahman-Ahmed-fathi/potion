export default function BrandsLoading() {
  return (
    <div className="mx-auto max-w-container px-4 py-8 md:py-12 lg:px-8">
      <div className="mb-6 h-4 w-28 rounded bg-cream-dark/60 skeleton animate-pulse" />
      <div className="mx-auto mb-10 max-w-2xl text-center space-y-3">
        <div className="mx-auto h-4 w-32 rounded bg-cream-dark/60 skeleton animate-pulse" />
        <div className="mx-auto h-10 w-72 rounded bg-cream-dark/60 skeleton animate-pulse" />
        <div className="mx-auto h-4 w-96 max-w-full rounded bg-cream-dark/60 skeleton animate-pulse" />
      </div>

      <div className="mb-14 h-64 rounded-3xl bg-cream-dark/40 skeleton animate-pulse" />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-48 rounded-2xl bg-cream-dark/40 skeleton animate-pulse" />
        ))}
      </div>
    </div>
  );
}
