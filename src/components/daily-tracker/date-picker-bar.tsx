"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";

function getShiftedDate(dateString: string, days: number): string {
  const [y, m, d] = dateString.split("-").map(Number);
  if (!y || !m || !d) return dateString;
  const current = new Date(Date.UTC(y, m - 1, d));
  current.setUTCDate(current.getUTCDate() + days);
  const nextY = current.getUTCFullYear();
  const nextM = String(current.getUTCMonth() + 1).padStart(2, "0");
  const nextD = String(current.getUTCDate()).padStart(2, "0");
  return `${nextY}-${nextM}-${nextD}`;
}

export function DatePickerBar({
  currentDate,
  currentTab,
  currentShift,
}: {
  currentDate: string;
  currentTab: string;
  currentShift?: string;
}) {
  const router = useRouter();

  const prevDate = getShiftedDate(currentDate, -1);
  const nextDate = getShiftedDate(currentDate, 1);
  const shiftParam = currentShift && currentShift !== "all" ? `&shift=${currentShift}` : "";

  const prevUrl = `/daily-tracker?date=${prevDate}&tab=${currentTab}${shiftParam}`;
  const nextUrl = `/daily-tracker?date=${nextDate}&tab=${currentTab}${shiftParam}`;

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="grid min-w-0 flex-1 gap-1 sm:max-w-xs">
        <div className="flex items-center justify-between">
          <label
            className="text-xs font-semibold text-gray-700 sm:text-sm"
            htmlFor="tracker-date"
          >
            Select Date
          </label>
        </div>
        <div className="relative">
          <Input
            className="cursor-pointer font-semibold w-fit rounded-xl border-gray-200"
            id="tracker-date"
            name="date"
            onChange={(e) => {
              const val = e.target.value;
              if (val && val !== currentDate) {
                router.push(`/daily-tracker?date=${val}&tab=${currentTab}${shiftParam}`);
              }
            }}
            type="date"
            value={currentDate}
          />
        </div>
      </div>

      <div className="flex items-center gap-2">
        <Link
          className="flex h-10 items-center gap-1 rounded-xl border border-gray-200 bg-white px-3.5 text-xs font-semibold text-gray-700 shadow-sm transition-colors hover:bg-gray-50 hover:text-gray-900 cursor-pointer"
          href={prevUrl}
        >
          ← Prev day
        </Link>
        <Link
          className="flex h-10 items-center gap-1 rounded-xl border border-gray-200 bg-white px-3.5 text-xs font-semibold text-gray-700 shadow-sm transition-colors hover:bg-gray-50 hover:text-gray-900 cursor-pointer"
          href={nextUrl}
        >
          Next day →
        </Link>
      </div>
    </div>
  );
}
