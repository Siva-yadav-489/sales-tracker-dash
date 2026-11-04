import { Card } from "@/components/ui/card";

export default function BillingLoading() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 py-6 sm:gap-6 sm:p-6 md:p-8 animate-pulse">
      {/* Header Skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="space-y-2">
          <div className="h-8 w-48 rounded-xl bg-gray-200/80" />
          <div className="h-4 w-72 rounded-lg bg-gray-100" />
        </div>
        <div className="flex gap-2">
          <div className="h-10 w-36 rounded-xl bg-gray-200/80" />
        </div>
      </div>

      {/* Tabs Skeleton */}
      <div className="flex gap-2">
        <div className="h-10 w-44 rounded-xl bg-gray-200/80" />
        <div className="h-10 w-44 rounded-xl bg-gray-100" />
      </div>

      {/* Month Filter Bar Skeleton */}
      <Card className="p-4 sm:p-5">
        <div className="flex items-center justify-between">
          <div className="h-10 w-48 rounded-xl bg-gray-100" />
          <div className="flex gap-2">
            <div className="h-10 w-24 rounded-xl bg-gray-100" />
            <div className="h-10 w-24 rounded-xl bg-gray-100" />
          </div>
        </div>
      </Card>

      {/* Invoices Table Skeleton */}
      <Card className="overflow-hidden border border-gray-200/80 bg-white shadow-xs">
        <div className="divide-y divide-gray-100">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              className="flex items-center justify-between p-4 sm:px-5"
              key={i}
            >
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 rounded-full bg-gray-200" />
                <div className="space-y-1.5">
                  <div
                    className="h-4 rounded bg-gray-200"
                    style={{ width: `${140 + (i % 3) * 25}px` }}
                  />
                  <div className="h-3 w-24 rounded bg-gray-100" />
                </div>
              </div>
              <div className="h-5 w-20 rounded bg-gray-200" />
            </div>
          ))}
        </div>
      </Card>
    </main>
  );
}

