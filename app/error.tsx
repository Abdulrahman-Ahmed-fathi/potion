"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { FONT_VARIABLES } from "@/lib/fonts";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="ar" dir="rtl" className={FONT_VARIABLES}>
      <body className="font-sans bg-canvas text-ink antialiased">
        <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 text-center">
          <h1 className="font-sans text-3xl md:text-4xl font-bold text-ink tracking-tight">
            Something went wrong
          </h1>
          <p className="mt-4 max-w-md text-muted text-base">
            We couldn&apos;t load this page right now. Please try again in a moment.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button
              className="rounded-xl bg-primary text-white hover:bg-primary-hover px-6"
              onClick={() => reset()}
            >
              Try again
            </Button>
            <Button
              variant="outline"
              className="rounded-xl border-primary text-primary hover:bg-primary hover:text-white px-6"
              asChild
            >
              <Link href="/">Return Home</Link>
            </Button>
          </div>
        </div>
      </body>
    </html>
  );
}
