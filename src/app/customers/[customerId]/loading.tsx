import { Card } from "@/components/ui/card";

export default function CustomerDetailLoading() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 sm:px-6 md:py-8 animate-pulse">
      {/* Header Skeleton */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl bg-gray-200" />
          <div className="h-7 w-48 rounded-lg bg-gray-200" />
        </div>
        <div className="h-9 w-28 rounded-xl bg-gray-100" />
      </div>

      <div className="grid gap-6">
        {/* Section 1 Details Card */}
        <Card className="rounded-2xl border border-gray-200/80 bg-white p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-4 border-b border-gray-100">
            <div className="space-y-1">
              <div className="h-5 w-36 rounded bg-gray-200" />
              <div className="h-3 w-52 rounded bg-gray-100" />
            </div>
            <div className="h-7 w-16 rounded-xl bg-gray-100" />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <div className="space-y-1.5" key={i}>
                <div className="h-3 w-20 rounded bg-gray-100" />
                <div className="h-4 w-28 rounded bg-gray-200" />
              </div>
            ))}
          </div>
        </Card>

        {/* Section 2 Subscription Card */}
        <Card className="rounded-2xl border border-gray-200/80 bg-white p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-4 border-b border-gray-100">
            <div className="h-5 w-40 rounded bg-gray-200" />
            <div className="h-7 w-20 rounded-xl bg-gray-100" />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div className="h-20 rounded-xl bg-gray-100" key={i} />
            ))}
          </div>
        </Card>

        {/* Section 3 Monthly Calendar Skeleton */}
        <Card className="rounded-2xl border border-gray-200/80 bg-white p-5 shadow-xs space-y-3">
          <div className="h-5 w-48 rounded bg-gray-200" />
          <div className="h-48 rounded-xl bg-gray-100" />
        </Card>
      </div>
    </main>
  );
}

