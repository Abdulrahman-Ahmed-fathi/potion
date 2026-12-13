"use client";

// Store-level error boundary. Next.js renders this whenever an unhandled error
// propagates out of a Server Component or a Client Component in this route
// segment. The user sees a friendly message and can retry without reloading.

import { useEffect } from "react";
import { BRAND_NAME } from "@/lib/brand";
import { useLocale } from "next-intl";

interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function StoreError({ error, reset }: ErrorProps) {
  const ar = useLocale() === "ar";
  useEffect(() => {
    // Log to an error-reporting service if one is configured. Never log PII.
    console.error("[StoreError]", error.digest ?? error.message);
  }, [error]);

  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center px-6 text-center">
      <div className="mb-6 text-5xl select-none" aria-hidden>
        🫗
      </div>
      <h1 className="font-serif text-2xl font-bold text-ink mb-2">
        {ar ? "حدث خطأ ما" : "Something went wrong"}
      </h1>
      <p className="text-muted text-sm max-w-sm mb-6">
        {ar ? `تعذر تحميل الصفحة حاليًا. يرجى المحاولة مرة أخرى أو التواصل مع دعم ${BRAND_NAME} إذا استمرت المشكلة.` : `We couldn't load this page right now. This is usually temporary — please try again or contact ${BRAND_NAME} support if it keeps happening.`}
      </p>
      <button
        type="button"
        onClick={reset}
        className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-primary/90 active:scale-95 transition-all"
      >
        {ar ? "حاول مرة أخرى" : "Try again"}
      </button>
      {error.digest && (
        <p className="mt-4 text-xs text-muted/60 font-mono">
          Ref: {error.digest}
        </p>
      )}
    </div>
  );
}
