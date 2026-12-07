import Link from "next/link";
import { Button } from "@/components/ui/button";
import { FONT_VARIABLES } from "@/lib/fonts";

export default function NotFound() {
  return (
    <html lang="ar" dir="rtl" className={FONT_VARIABLES}>
      <body className="font-sans bg-canvas text-ink antialiased">
        <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 text-center">
          <p className="text-sm uppercase tracking-widest text-primary font-bold">404</p>
          <h1 className="mt-4 font-sans text-4xl md:text-5xl font-bold text-ink tracking-tight">
            Page Not Found
          </h1>
          <p className="mt-4 max-w-md text-muted text-base">
            The page you are looking for does not exist or may have been moved.
          </p>
          <Button className="mt-8 rounded-xl bg-primary text-white hover:bg-primary-hover px-8 py-3" asChild>
            <Link href="/">Return Home</Link>
          </Button>
        </div>
      </body>
    </html>
  );
}
