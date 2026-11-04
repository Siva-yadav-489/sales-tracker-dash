import { Card } from "@/components/ui/card";

export default function StatisticsLoading() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 py-6 sm:gap-6 sm:p-6 md:p-8 animate-pulse">
      {/* Header Skeleton */}
      <div className="space-y-2">
        <div className="h-8 w-56 rounded-xl bg-gray-200/80" />
        <div className="h-4 w-72 rounded-lg bg-gray-100" />
      </div>

      {/* Segmented Control Skeleton */}
      <div className="flex gap-2">
        <div className="h-10 w-32 rounded-xl bg-gray-200/80" />
        <div className="h-10 w-32 rounded-xl bg-gray-100" />
        <div className="h-10 w-44 rounded-xl bg-gray-100" />
      </div>

      {/* Date Range Filter Bar Skeleton */}
      <Card className="p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="grid grid-cols-2 gap-3 flex-1">
            <div className="space-y-1">
              <div className="h-3 w-16 rounded bg-gray-200" />
              <div className="h-10 w-full rounded-xl bg-gray-100" />
            </div>
            <div className="space-y-1">
              <div className="h-3 w-16 rounded bg-gray-200" />
              <div className="h-10 w-full rounded-xl bg-gray-100" />
            </div>
          </div>
          <div className="h-10 w-28 rounded-xl bg-gray-200/80" />
        </div>
      </Card>

      {/* Metric Cards Skeleton */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <Card className="p-4 space-y-2" key={i}>
            <div className="h-3 w-20 rounded bg-gray-200" />
            <div className="h-7 w-24 rounded bg-gray-100" />
          </Card>
        ))}
      </div>

      {/* Breakdown Tables Skeleton */}
      <div className="grid gap-4 lg:grid-cols-2">
        {Array.from({ length: 2 }).map((_, i) => (
          <Card className="p-5 space-y-3" key={i}>
            <div className="h-5 w-32 rounded bg-gray-200" />
            <div className="divide-y divide-gray-100">
              {Array.from({ length: 4 }).map((_, j) => (
                <div className="flex justify-between py-2.5" key={j}>
                  <div className="h-4 w-24 rounded bg-gray-100" />
                  <div className="h-4 w-16 rounded bg-gray-200" />
                </div>
              ))}
            </div>
          </Card>
        ))}
      </div>
    </main>
  );
}

