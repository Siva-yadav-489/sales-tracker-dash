"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";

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
  const [isPending, startTransition] = useTransition();

  function handleDateChange(newDate: string) {
    if (!newDate || newDate === currentDate) return;
    startTransition(() => {
      const shiftParam = currentShift && currentShift !== "all" ? `&shift=${currentShift}` : "";
      router.push(`/daily-tracker?date=${newDate}&tab=${currentTab}${shiftParam}`);
    });
  }

  function shiftDay(days: number) {
    const [y, m, d] = currentDate.split("-").map(Number);
    if (!y || !m || !d) return;
    const current = new Date(Date.UTC(y, m - 1, d));
    current.setUTCDate(current.getUTCDate() + days);
    const nextY = current.getUTCFullYear();
    const nextM = String(current.getUTCMonth() + 1).padStart(2, "0");
    const nextD = String(current.getUTCDate()).padStart(2, "0");
    handleDateChange(`${nextY}-${nextM}-${nextD}`);
  }

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="grid min-w-0 flex-1 gap-1 sm:max-w-xs">
        <div className="flex items-center justify-between">
          <label
            className="text-xs font-medium sm:text-sm text-zinc-700"
            htmlFor="tracker-date"
          >
            Select Date
          </label>
        </div>
        <div className="relative">
          <Input
            className="cursor-pointer font-medium w-fit"
            defaultValue={currentDate}
            disabled={isPending}
            id="tracker-date"
            name="date"
            onChange={(e) => handleDateChange(e.target.value)}
            type="date"
          />
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          className="flex h-10 items-center gap-1 rounded-md border border-[#cbdcf0] bg-[#fbfdff] px-3 text-xs font-medium text-zinc-700 transition-colors hover:bg-[#e1eefb] hover:text-zinc-950 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
          disabled={isPending}
          onClick={() => shiftDay(-1)}
          type="button"
        >
          ← Prev day
        </button>
        <button
          className="flex h-10 items-center gap-1 rounded-md border border-[#cbdcf0] bg-[#fbfdff] px-3 text-xs font-medium text-zinc-700 transition-colors hover:bg-[#e1eefb] hover:text-zinc-950 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
          disabled={isPending}
          onClick={() => shiftDay(1)}
          type="button"
        >
          Next day →
        </button>
      </div>

      {isPending && (
        <div className="flex items-center gap-2 text-xs font-medium text-[#2f5d8a]">
          <span className="size-3.5 animate-spin rounded-full border-2 border-[#2f5d8a] border-t-transparent" />
          Fetching records…
        </div>
      )}
    </div>
  );
}
