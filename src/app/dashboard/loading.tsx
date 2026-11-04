import { Card } from "@/components/ui/card";

export default function DashboardLoading() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 py-6 sm:gap-6 sm:p-6 md:p-8 animate-pulse">
      {/* Welcome Banner Skeleton */}
      <div className="space-y-2">
        <div className="h-8 w-64 rounded-xl bg-gray-200/80" />
        <div className="h-4 w-48 rounded-lg bg-gray-100" />
      </div>

      {/* Top 3 Metric Cards Skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <Card className="p-5 space-y-3" key={i}>
            <div className="h-4 w-28 rounded bg-gray-200" />
            <div className="h-8 w-36 rounded bg-gray-100" />
            <div className="h-3 w-24 rounded bg-gray-100" />
          </Card>
        ))}
      </div>

      {/* Quick Action Grid Skeleton */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card className="p-4 flex items-center gap-3" key={i}>
            <div className="size-10 rounded-xl bg-gray-200" />
            <div className="space-y-1.5 flex-1">
              <div className="h-4 w-20 rounded bg-gray-200" />
              <div className="h-3 w-16 rounded bg-gray-100" />
            </div>
          </Card>
        ))}
      </div>

      {/* Daily Progress Cards Skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {Array.from({ length: 2 }).map((_, i) => (
          <Card className="p-5 space-y-4" key={i}>
            <div className="flex justify-between items-center">
              <div className="h-5 w-36 rounded bg-gray-200" />
              <div className="h-4 w-20 rounded bg-gray-100" />
            </div>
            <div className="h-3 w-full rounded-full bg-gray-100" />
            <div className="flex justify-between">
              <div className="h-4 w-24 rounded bg-gray-100" />
              <div className="h-4 w-24 rounded bg-gray-100" />
            </div>
          </Card>
        ))}
      </div>
    </main>
  );
}

