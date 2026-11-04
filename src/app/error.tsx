"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log unexpected runtime error
    console.error("Runtime error caught by boundary:", error);
  }, [error]);

  return (
    <main className="mx-auto flex min-h-[60vh] w-full max-w-xl flex-col items-center justify-center p-6 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-100 text-rose-700 text-2xl font-bold shadow-xs mb-4">
        ⚠️
      </div>

      <h1 className="font-heading text-2xl font-extrabold text-gray-900 tracking-tight sm:text-3xl">
        Something went wrong
      </h1>

      <p className="mt-2 text-sm text-gray-600 leading-relaxed max-w-md">
        An unexpected error occurred while loading this page. Your dairy records, customer deliveries, and invoices in the database are <strong className="text-gray-800">safe and unaffected</strong>.
      </p>

      {error.message && (
        <div className="mt-4 w-full rounded-xl bg-gray-50 border border-gray-200/80 p-3 text-xs text-gray-600 text-left font-mono break-words">
          <span className="font-semibold text-gray-800">Reason: </span>
          {error.message}
        </div>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Button
          className="bg-brand-primary hover:bg-brand-primary-hover text-white rounded-xl shadow-xs font-semibold px-5"
          onClick={() => reset()}
          type="button"
        >
          Try Again
        </Button>

        <Link href="/daily-tracker">
          <Button
            className="rounded-xl border-gray-200 shadow-xs font-semibold px-5"
            variant="outline"
          >
            Go to Daily Tracker
          </Button>
        </Link>
      </div>

      {error.digest && (
        <p className="mt-6 text-[11px] text-gray-400">
          Error Reference: <span className="font-mono">{error.digest}</span>
        </p>
      )}
    </main>
  );
}

