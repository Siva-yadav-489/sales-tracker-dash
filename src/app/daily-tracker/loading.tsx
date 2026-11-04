import { DailyTrackerSkeleton } from "@/components/daily-tracker/daily-tracker-skeleton";

export default function DailyTrackerLoading() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 py-6 sm:gap-6 sm:p-6 md:p-8 animate-pulse">
      {/* Date Picker Bar Skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="space-y-1.5">
          <div className="h-8 w-44 rounded-xl bg-gray-200/80" />
          <div className="h-4 w-60 rounded-lg bg-gray-100" />
        </div>
        <div className="h-10 w-48 rounded-xl bg-gray-200/80" />
      </div>

      {/* Tabs Skeleton */}
      <div className="flex gap-2">
        <div className="h-10 w-36 rounded-xl bg-gray-200/80" />
        <div className="h-10 w-36 rounded-xl bg-gray-100" />
      </div>

      {/* Table Skeleton */}
      <DailyTrackerSkeleton count={6} />
    </main>
  );
}

