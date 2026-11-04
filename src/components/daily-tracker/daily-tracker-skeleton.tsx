import { Card } from "@/components/ui/card";

export function DailyTrackerSkeleton({ count = 6 }: { count?: number }) {
  return (
    <Card className="overflow-visible border border-gray-200/80 bg-white shadow-xs">
      {/* Desktop Table Header Skeleton */}
      <div className="hidden bg-gray-50/80 px-4 sm:px-5 py-3 text-xs font-bold uppercase tracking-wider text-gray-400 rounded-t-2xl md:grid md:grid-cols-[1fr_130px_280px] md:gap-4 md:items-center">
        <span>Party</span>
        <span className="text-center">Quantity (L)</span>
        <span className="text-left">Actions</span>
      </div>

      <div className="divide-y divide-gray-100">
        {Array.from({ length: count }).map((_, i) => (
          <div
            className="flex flex-col gap-3 p-4 sm:p-5 md:grid md:grid-cols-[1fr_130px_280px] md:gap-4 md:items-center"
            key={i}
          >
            {/* Name & Details Column */}
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 shrink-0 rounded-full bg-gray-200 animate-pulse" />
              <div className="flex flex-col gap-1.5 flex-1 min-w-0">
                <div
                  className="h-4 rounded bg-gray-200 animate-pulse"
                  style={{ width: `${60 + (i % 3) * 15}%` }}
                />
                <div className="h-3 w-24 rounded bg-gray-100 animate-pulse" />
              </div>
            </div>

            {/* Quantity Column */}
            <div className="flex items-center justify-between md:justify-center">
              <span className="text-xs text-gray-400 font-medium md:hidden">Quantity:</span>
              <div className="h-7 w-20 rounded-full bg-gray-200 animate-pulse" />
            </div>

            {/* Actions Column */}
            <div className="flex items-center gap-2 pt-2 md:pt-0 border-t border-gray-100 md:border-0 justify-end md:justify-start">
              <div className="h-9 w-24 rounded-xl bg-gray-200 animate-pulse" />
              <div className="h-9 w-20 rounded-xl bg-gray-100 animate-pulse" />
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

