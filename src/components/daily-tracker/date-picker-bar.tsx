"use client";

import { useRouter } from "next/navigation";
import { useEffect, useOptimistic, useTransition } from "react";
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
  isPending: externalIsPending,
  onNavigate: externalOnNavigate,
}: {
  currentDate: string;
  currentTab: string;
  currentShift?: string;
  isPending?: boolean;
  onNavigate?: (url: string, newDate: string) => void;
}) {
  const router = useRouter();
  const [internalIsPending, startTransition] = useTransition();
  const isPending = externalIsPending ?? internalIsPending;

  const [optimisticDate, setOptimisticDate] = useOptimistic(
    currentDate,
    (_, next: string) => next,
  );

  const prevDate = getShiftedDate(currentDate, -1);
  const nextDate = getShiftedDate(currentDate, 1);
  const shiftParam =
    currentShift && currentShift !== "all" ? `&shift=${currentShift}` : "";

  const prevUrl = `/daily-tracker?date=${prevDate}&tab=${currentTab}${shiftParam}`;
  const nextUrl = `/daily-tracker?date=${nextDate}&tab=${currentTab}${shiftParam}`;

  useEffect(() => {
    // Warm router cache for adjacent days so prev/next navigation is instant
    router.prefetch(prevUrl);
    router.prefetch(nextUrl);
  }, [prevUrl, nextUrl, router]);

  function handleDateChange(val: string) {
    if (val && val !== currentDate) {
      startTransition(() => {
        setOptimisticDate(val);
        if (externalOnNavigate) {
          externalOnNavigate(
            `/daily-tracker?date=${val}&tab=${currentTab}${shiftParam}`,
            val,
          );
        } else {
          router.push(
            `/daily-tracker?date=${val}&tab=${currentTab}${shiftParam}`,
          );
        }
      });
    }
  }

  function handleNavigate(url: string, newDate: string) {
    startTransition(() => {
      setOptimisticDate(newDate);
      if (externalOnNavigate) {
        externalOnNavigate(url, newDate);
      } else {
        router.push(url);
      }
    });
  }

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="grid min-w-0 flex-1 gap-1 sm:max-w-xs">
        <label
          className="text-xs font-semibold text-gray-700 sm:text-sm flex items-center justify-between"
          htmlFor="tracker-date"
        >
          <span>Select Date</span>
        </label>
        <div>
          <Input
            className="cursor-pointer font-semibold w-fit rounded-xl border-gray-200 disabled:opacity-75"
            disabled={isPending}
            id="tracker-date"
            name="date"
            onChange={(e) => handleDateChange(e.target.value)}
            type="date"
            value={optimisticDate}
          />
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          className="flex h-10 items-center gap-1 rounded-xl border border-gray-200 bg-white px-3.5 text-xs font-semibold text-gray-700 shadow-sm transition-colors hover:bg-gray-50 hover:text-gray-900 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          disabled={isPending}
          onClick={() => handleNavigate(prevUrl, prevDate)}
          type="button"
        >
          ← Prev day
        </button>
        <button
          className="flex h-10 items-center gap-1 rounded-xl border border-gray-200 bg-white px-3.5 text-xs font-semibold text-gray-700 shadow-sm transition-colors hover:bg-gray-50 hover:text-gray-900 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          disabled={isPending}
          onClick={() => handleNavigate(nextUrl, nextDate)}
          type="button"
        >
          Next day →
        </button>
      </div>
    </div>
  );
}
