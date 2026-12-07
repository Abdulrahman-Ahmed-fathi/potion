import { Link } from "@/i18n/routing";
import { Button } from "@/components/ui/button";

export default function ProductNotFound() {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center px-4 text-center">
      <h1 className="font-sans text-3xl font-bold text-ink">Product Not Found</h1>
      <p className="mt-4 text-muted text-base">
        This product may no longer be available.
      </p>
      <Button className="mt-6 rounded-xl bg-primary text-white hover:bg-primary-hover px-6" asChild>
        <Link href="/products">Browse all products</Link>
      </Button>
    </div>
  );
}
