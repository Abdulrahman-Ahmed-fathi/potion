export default function BundlesLoading() {
  return (
    <div className="mx-auto max-w-container px-4 py-8 md:py-12 lg:px-8">
      <div className="mb-6 h-4 w-32 rounded bg-cream-dark/60 skeleton animate-pulse" />
      <div className="mb-12 h-56 rounded-3xl bg-cream-dark/40 skeleton animate-pulse" />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-96 rounded-2xl bg-cream-dark/40 skeleton animate-pulse" />
        ))}
      </div>
    </div>
  );
}
