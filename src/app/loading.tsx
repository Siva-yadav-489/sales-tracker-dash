export default function Loading() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 py-6 sm:gap-6 sm:p-6 md:p-8 animate-pulse">
      {/* Header skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="space-y-2">
          <div className="h-8 w-48 rounded-xl bg-gray-200/80" />
          <div className="h-4 w-72 rounded-lg bg-gray-100" />
        </div>
        <div className="flex gap-2">
          <div className="h-10 w-28 rounded-xl bg-gray-100" />
          <div className="h-10 w-28 rounded-xl bg-gray-100" />
        </div>
      </div>

      {/* Metric / Filter Cards Skeleton */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="rounded-2xl border border-gray-200/70 bg-white p-4 shadow-xs"
          >
            <div className="h-3 w-20 rounded bg-gray-200/80 mb-2" />
            <div className="h-7 w-28 rounded-lg bg-gray-100" />
          </div>
        ))}
      </div>

      {/* Main Content Card Skeleton */}
      <div className="rounded-2xl border border-gray-200/70 bg-white p-5 shadow-xs space-y-4">
        <div className="flex justify-between items-center border-b border-gray-100 pb-3">
          <div className="h-5 w-36 rounded bg-gray-200/80" />
          <div className="h-8 w-24 rounded-lg bg-gray-100" />
        </div>
        <div className="space-y-3 pt-2">
          {[1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="flex items-center justify-between py-2 border-b border-gray-50 last:border-none"
            >
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 rounded-full bg-gray-100" />
                <div className="space-y-1.5">
                  <div className="h-4 w-32 rounded bg-gray-200/80" />
                  <div className="h-3 w-20 rounded bg-gray-100" />
                </div>
              </div>
              <div className="h-8 w-24 rounded-xl bg-gray-100" />
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}

