export default function Loading() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-3 py-8 sm:px-4 md:px-8">
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className="size-5 animate-spin rounded-full border-2 border-[#2f5d8a] border-t-transparent"
        />
        <p className="text-sm font-medium text-zinc-600">Loading page…</p>
      </div>
      <div className="grid gap-4">
        <div className="h-14 w-full animate-pulse rounded-lg bg-[#e1eefb]/60" />
        <div className="h-48 w-full animate-pulse rounded-lg bg-[#e1eefb]/40" />
      </div>
    </div>
  );
}
