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
    <div className="rounded-2xl border border-stone-200 bg-white p-8 text-center shadow-sm">
      <h2 className="text-lg font-medium">This page couldn&apos;t be loaded</h2>
      <p className="mt-2 text-sm text-stone-500">
        The server or database may be temporarily unavailable.
      </p>
      <Button className="mt-4" onClick={() => reset()}>
        Try again
      </Button>
    </div>
  );
}
