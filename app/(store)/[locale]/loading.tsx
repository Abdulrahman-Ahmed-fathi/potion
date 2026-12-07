// Shown instantly while the next storefront page is being prepared, so a click
// always gives immediate feedback instead of a frozen screen.
export default function StoreLoading() {
  return (
    <div className="mx-auto max-w-container px-4 py-12 lg:px-8" aria-busy="true" aria-live="polite">
      <div className="mb-8 h-9 w-56 skeleton" />
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="space-y-3">
            <div className="aspect-[3/4] w-full skeleton" />
            <div className="h-4 w-3/4 skeleton" />
            <div className="h-4 w-1/3 skeleton" />
          </div>
        ))}
      </div>
    </div>
  );
}
