import { Card } from "@/components/ui/card";

export default function SuppliersLoading() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 py-6 sm:gap-6 sm:p-6 md:p-8 animate-pulse">
      {/* Header Skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="space-y-2">
          <div className="h-8 w-44 rounded-xl bg-gray-200/80" />
          <div className="h-4 w-72 rounded-lg bg-gray-100" />
        </div>
        <div className="flex gap-2">
          <div className="h-10 w-28 rounded-xl bg-gray-100" />
          <div className="h-10 w-28 rounded-xl bg-gray-200/80" />
        </div>
      </div>

      {/* Search & Filter Bar Skeleton */}
      <Card className="p-3 sm:p-4">
        <div className="grid gap-2 sm:grid-cols-[1fr_11rem] sm:items-center">
          <div className="h-10 rounded-xl bg-gray-100" />
          <div className="h-10 rounded-xl bg-gray-100" />
        </div>
      </Card>

      {/* Summary KPI Strip Skeleton */}
      <div className="rounded-xl bg-white border border-gray-200/80 p-3 flex justify-between">
        <div className="h-4 w-32 rounded bg-gray-200/80" />
        <div className="h-4 w-32 rounded bg-gray-100 hidden sm:block" />
        <div className="h-4 w-32 rounded bg-gray-100 hidden sm:block" />
      </div>

      {/* Table Skeleton */}
      <Card className="overflow-hidden border border-gray-200/80 bg-white shadow-xs">
        <div className="hidden bg-gray-50/80 px-5 py-3.5 border-b border-gray-100 md:grid md:grid-cols-4 gap-4">
          <div className="h-4 w-28 rounded bg-gray-200" />
          <div className="h-4 w-24 rounded bg-gray-200" />
          <div className="h-4 w-20 rounded bg-gray-200" />
          <div className="h-4 w-16 rounded bg-gray-200" />
        </div>
        <div className="divide-y divide-gray-100">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              className="flex items-center justify-between p-4 sm:px-5"
              key={i}
            >
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-gray-200" />
                <div className="space-y-1.5">
                  <div
                    className="h-4 rounded bg-gray-200"
                    style={{ width: `${120 + (i % 3) * 30}px` }}
                  />
                  <div className="h-3 w-28 rounded bg-gray-100" />
                </div>
              </div>
              <div className="h-6 w-16 rounded-full bg-gray-100" />
            </div>
          ))}
        </div>
      </Card>
    </main>
  );
}

