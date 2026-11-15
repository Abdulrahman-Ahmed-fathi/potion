"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

// Keeps the admin sidebar/topbar visible when a single admin page fails.
export default function AdminError({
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
    <div className="rounded-2xl border border-line bg-surface p-8 text-center shadow-xs">
      <h2 className="text-xl font-bold text-ink">This page couldn&apos;t be loaded</h2>
      <p className="mt-2 text-sm text-muted">
        The server or database may be temporarily unavailable.
      </p>
      <Button className="mt-5 rounded-xl bg-primary text-white hover:bg-primary-hover px-6" onClick={() => reset()}>
        Try again
      </Button>
    </div>
  );
}
