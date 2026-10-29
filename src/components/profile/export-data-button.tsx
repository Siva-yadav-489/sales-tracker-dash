"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

export function ExportDataButton() {
  const [isExporting, setIsExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleExport() {
    setIsExporting(true);
    setError(null);
    try {
      const response = await fetch("/api/export");
      if (!response.ok) {
        throw new Error(`Export failed (${response.status})`);
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      // Use filename from Content-Disposition header if available
      const disposition = response.headers.get("Content-Disposition") ?? "";
      const match = disposition.match(/filename="([^"]+)"/);
      a.download = match?.[1] ?? "milkkaatha-export.csv";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Export failed. Please try again.");
    } finally {
      setIsExporting(false);
    }
  }

  return (
    <div className="rounded-2xl border border-gray-200/80 bg-white p-6 shadow-xs">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div className="min-w-0">
          <h3 className="text-sm font-bold text-gray-900">Export Your Data (Backup)</h3>
          <p className="text-xs text-gray-500 mt-1 leading-relaxed max-w-lg">
            Downloads a comprehensive <span className="font-semibold text-gray-700">.csv file</span> containing
            all your current records — customers, suppliers, active subscriptions, daily deliveries &amp; purchases,
            and monthly invoices.
          </p>
          <div className="mt-2 flex items-center gap-1.5 text-[11px] text-emerald-700 font-medium bg-emerald-50 border border-emerald-200/80 rounded-lg px-2.5 py-1 w-fit">
            <svg className="size-3.5 text-emerald-600 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
            <span>Safe &amp; read-only: creates an offline copy for Excel/Sheets without altering any existing data.</span>
          </div>
          {error ? (
            <p className="mt-2 text-xs font-semibold text-rose-600">{error}</p>
          ) : null}
        </div>
        <Button
          className="shrink-0 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-gray-800 font-semibold shadow-xs gap-2"
          disabled={isExporting}
          onClick={handleExport}
          type="button"
          variant="outline"
        >
          {isExporting ? (
            <>
              <span className="size-3.5 animate-spin rounded-full border-2 border-gray-400 border-t-transparent" />
              Exporting…
            </>
          ) : (
            <>
              <svg className="size-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              Download CSV
            </>
          )}
        </Button>
      </div>
    </div>
  );
}

