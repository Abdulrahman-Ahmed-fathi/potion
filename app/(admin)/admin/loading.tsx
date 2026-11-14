export default function AdminLoading() {
  return (
    <div className="space-y-4" aria-busy="true" aria-live="polite">
      <div className="h-8 w-48 skeleton" />
      <div className="h-24 w-full skeleton" />
      <div className="h-64 w-full skeleton" />
    </div>
  );
}
