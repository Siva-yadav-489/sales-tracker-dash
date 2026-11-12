"use client";

import { Button } from "@/components/ui/button";
import { calculatePageCount, DEFAULT_PAGE_SIZE } from "@/lib/pagination";
import { cn } from "@/lib/utils";

interface PaginationBarProps {
  page: number;
  pageSize?: number;
  total: number;
  onPageChange: (nextPage: number) => void;
  isPending?: boolean;
  itemLabel?: string;
  className?: string;
}

export function PaginationBar({
  page,
  pageSize = DEFAULT_PAGE_SIZE,
  total,
  onPageChange,
  isPending = false,
  itemLabel = "records",
  className,
}: PaginationBarProps) {
  const pageCount = calculatePageCount(total, pageSize);
  const start = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, total);

  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-t border-gray-100 bg-white rounded-b-2xl",
        className,
      )}
    >
      <p className="text-xs text-gray-500 font-medium tabular-nums">
        {total === 0 ? (
          <>0 {itemLabel}</>
        ) : (
          <>
            Showing <span className="font-semibold text-gray-700">{start}–{end}</span> of{" "}
            <span className="font-semibold text-gray-700">{total}</span> {itemLabel}{" "}
            <span className="hidden sm:inline text-gray-400">
              · Page {page} of {pageCount}
            </span>
          </>
        )}
      </p>
      <div className="flex items-center gap-2">
        <Button
          disabled={isPending || page <= 1}
          onClick={() => onPageChange(page - 1)}
          type="button"
          variant="outline"
          className="rounded-xl h-8 px-3 text-xs"
        >
          Previous
        </Button>
        <span className="text-xs font-semibold text-gray-600 tabular-nums sm:hidden">
          {page} / {pageCount}
        </span>
        <Button
          disabled={isPending || page >= pageCount}
          onClick={() => onPageChange(page + 1)}
          type="button"
          variant="outline"
          className="rounded-xl h-8 px-3 text-xs"
        >
          Next
        </Button>
      </div>
    </div>
  );
}

