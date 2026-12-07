"use client";

import { useState, useTransition } from "react";
import type { ActionResponse } from "@/actions/types";
import { Card } from "@/components/ui/card";
import { formatCurrency, formatDecimal } from "@/lib/format";

export interface CalendarDayItem {
  date: string; // "YYYY-MM-DD"
  day: number;
  dayOfWeek: number; // 0=Sun, 6=Sat
  status?: "DELIVERED" | "PURCHASED" | "SKIPPED" | "CANCELLED";
  quantity?: string;
  unitPrice?: string;
  milkType?: string;
  amount?: string;
  details?: Array<{
    id: string;
    milkType: string;
    quantity: string;
    unitPrice: string;
    status: string;
    amount: string;
  }>;
}

export interface MonthlyActivityData {
  year: number;
  month: number;
  startDate: string;
  endDate: string;
  totalActiveDays: number;
  totalSkippedDays: number;
  totalLitres: string;
  totalAmount: string;
  days: CalendarDayItem[];
}

export interface MonthlyActivityCalendarProps {
  entityName: string;
  entityType: "customer" | "supplier";
  initialData: MonthlyActivityData;
  todayDate: string; // "YYYY-MM-DD"
  onFetchMonth: (year: number, month: number) => Promise<ActionResponse<MonthlyActivityData>>;
}

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function MonthlyActivityCalendar({
  entityName,
  entityType,
  initialData,
  todayDate,
  onFetchMonth,
}: MonthlyActivityCalendarProps) {
  const [data, setData] = useState<MonthlyActivityData>(initialData);
  const [isPending, startTransition] = useTransition();
  const [selectedDay, setSelectedDay] = useState<CalendarDayItem | null>(null);

  const activeLabel = entityType === "customer" ? "Delivered" : "Purchased";
  const actionNoun = entityType === "customer" ? "Deliveries" : "Purchases";

  function handleMonthChange(newYear: number, newMonth: number) {
    if (newYear === data.year && newMonth === data.month) return;
    startTransition(async () => {
      setSelectedDay(null);
      try {
        const next = await onFetchMonth(newYear, newMonth);
        if (next.success && next.data) {
          setData(next.data);
        } else if (next.error) {
          console.error("Failed to fetch monthly activity", next.error);
        }
      } catch (err) {
        console.error("Failed to fetch monthly activity", err);
      }
    });
  }

  function handlePrevMonth() {
    let prevM = data.month - 1;
    let prevY = data.year;
    if (prevM < 1) {
      prevM = 12;
      prevY -= 1;
    }
    handleMonthChange(prevY, prevM);
  }

  function handleNextMonth() {
    let nextM = data.month + 1;
    let nextY = data.year;
    if (nextM > 12) {
      nextM = 1;
      nextY += 1;
    }
    handleMonthChange(nextY, nextM);
  }

  const [currY, currM] = todayDate.split("-").map(Number);
  const isCurrentMonth = currY === data.year && currM === data.month;

  // Compute offset for the first day of the month
  const firstDayOfWeek = data.days.length > 0 ? data.days[0].dayOfWeek : 0;
  const blankCells = Array.from({ length: firstDayOfWeek });

  return (
    <Card className="overflow-hidden rounded-2xl border border-gray-200/80 bg-white shadow-xs">
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-gray-100 bg-gray-50/50 p-4 sm:p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-gray-900">
              {MONTH_NAMES[data.month - 1]} {data.year} {actionNoun}
            </h2>
            {isCurrentMonth && (
              <span className="inline-flex items-center rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                Current Month
              </span>
            )}
            {isPending && (
              <span className="text-xs text-emerald-700 font-semibold animate-pulse">
                Updating…
              </span>
            )}
          </div>
          <p className="text-xs text-gray-500 mt-0.5">
            Daily activity breakdown for {entityName}
          </p>
        </div>

        {/* Month Selector Controls */}
        <div className="flex items-center gap-2">
          {!isCurrentMonth && (
            <button
              className="rounded-xl border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-gray-700 shadow-xs hover:bg-gray-50 transition-colors cursor-pointer disabled:opacity-50"
              disabled={isPending}
              onClick={() => handleMonthChange(currY, currM)}
              type="button"
            >
              Today
            </button>
          )}
          <button
            aria-label="Previous month"
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-gray-200 bg-white text-xs font-bold text-gray-700 shadow-xs hover:bg-gray-50 transition-colors cursor-pointer disabled:opacity-50"
            disabled={isPending}
            onClick={handlePrevMonth}
            type="button"
          >
            ←
          </button>
          <span className="min-w-28 text-center text-xs font-bold text-gray-800">
            {MONTH_NAMES[data.month - 1].slice(0, 3)} {data.year}
          </span>
          <button
            aria-label="Next month"
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-gray-200 bg-white text-xs font-bold text-gray-700 shadow-xs hover:bg-gray-50 transition-colors cursor-pointer disabled:opacity-50"
            disabled={isPending}
            onClick={handleNextMonth}
            type="button"
          >
            →
          </button>
        </div>
      </div>

      {/* KPI Summary Chips */}
      <div className="grid grid-cols-2 gap-2 border-b border-gray-100 bg-white p-3 sm:grid-cols-4 sm:p-4 text-xs">
        <div className="rounded-xl bg-emerald-50/70 border border-emerald-100 p-2.5">
          <p className="text-[11px] font-medium text-emerald-800">
            {activeLabel} Days
          </p>
          <p className="text-base font-bold text-emerald-950 mt-0.5">
            {data.totalActiveDays} <span className="text-xs font-semibold">days</span>
          </p>
        </div>
        <div className="rounded-xl bg-emerald-50/70 border border-emerald-100 p-2.5">
          <p className="text-[11px] font-medium text-emerald-800">
            Total Volume
          </p>
          <p className="text-base font-bold text-emerald-950 mt-0.5">
            {formatDecimal(data.totalLitres)} <span className="text-xs font-semibold">L</span>
          </p>
        </div>
        <div className="rounded-xl bg-amber-50/70 border border-amber-100 p-2.5">
          <p className="text-[11px] font-medium text-amber-800">Skipped Days</p>
          <p className="text-base font-bold text-amber-950 mt-0.5">
            {data.totalSkippedDays} <span className="text-xs font-semibold">days</span>
          </p>
        </div>
        <div className="rounded-xl bg-gray-50 border border-gray-200/80 p-2.5">
          <p className="text-[11px] font-medium text-gray-600">Running Total</p>
          <p className="text-base font-bold text-gray-900 mt-0.5">
            {formatCurrency(data.totalAmount)}
          </p>
        </div>
      </div>

      {/* Calendar Grid */}
      <div
        className={`p-3 sm:p-4 transition-opacity duration-200 ${
          isPending ? "opacity-50 pointer-events-none" : "opacity-100"
        }`}
      >
        {/* Weekday headers */}
        <div className="grid grid-cols-7 gap-1 sm:gap-2 mb-1.5 text-center text-[10px] sm:text-xs font-bold text-gray-400 uppercase tracking-wider">
          {WEEKDAYS.map((w) => (
            <div className="py-1" key={w}>
              {w}
            </div>
          ))}
        </div>

        {/* Days grid */}
        <div className="grid grid-cols-7 gap-1 sm:gap-2">
          {/* Offset blank cells */}
          {blankCells.map((_, i) => (
            <div className="h-11 sm:h-14 rounded-xl bg-transparent" key={`blank-${i}`} />
          ))}

          {/* Actual days */}
          {data.days.map((item) => {
            const isToday = item.date === todayDate;
            const isFuture = item.date > todayDate;
            const isSelected = selectedDay?.date === item.date;

            const isDeliveredOrPurchased =
              item.status === "DELIVERED" || item.status === "PURCHASED";
            const isSkipped = item.status === "SKIPPED";
            const isCancelled = item.status === "CANCELLED";

            let bgClass = "bg-white border-gray-100 text-gray-700 hover:bg-gray-50";
            if (isDeliveredOrPurchased) {
              bgClass =
                "bg-emerald-50/90 border-emerald-200 text-emerald-900 hover:bg-emerald-100/90";
            } else if (isSkipped) {
              bgClass =
                "bg-amber-50/90 border-amber-200 text-amber-900 hover:bg-amber-100/90";
            } else if (isCancelled) {
              bgClass =
                "bg-rose-50/80 border-rose-200 text-rose-800 hover:bg-rose-100/80";
            } else if (isFuture) {
              bgClass = "bg-gray-50/40 border-dashed border-gray-200/60 text-gray-400";
            }

            return (
              <button
                className={`relative flex h-11 sm:h-14 flex-col justify-between rounded-xl border p-1 text-left transition-all cursor-pointer ${bgClass} ${
                  isToday ? "ring-2 ring-emerald-600 ring-offset-1 font-bold" : ""
                } ${isSelected ? "ring-2 ring-brand-primary ring-offset-2" : ""}`}
                key={item.date}
                onClick={() => setSelectedDay(item)}
                type="button"
              >
                {/* Top line: Day number + Today indicator */}
                <div className="flex items-center justify-between w-full">
                  <span
                    className={`text-[11px] sm:text-xs font-semibold ${
                      isDeliveredOrPurchased
                        ? "text-emerald-950 font-bold"
                        : isSkipped
                          ? "text-amber-950 font-bold"
                          : isToday
                            ? "text-emerald-700 font-extrabold"
                            : "text-gray-700"
                    }`}
                  >
                    {item.day}
                  </span>
                  {isToday && (
                    <span className="size-1.5 rounded-full bg-emerald-600" />
                  )}
                </div>

                {/* Bottom line: Quantity or status indicator */}
                <div className="mt-auto overflow-hidden text-right">
                  {isDeliveredOrPurchased && item.quantity ? (
                    <span className="inline-block max-w-full truncate text-[10px] sm:text-xs font-bold text-emerald-800">
                      {formatDecimal(item.quantity)}L
                    </span>
                  ) : isSkipped ? (
                    <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-amber-700">
                      Skip
                    </span>
                  ) : isCancelled ? (
                    <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-rose-600">
                      Off
                    </span>
                  ) : isFuture ? (
                    <span className="text-[9px] text-gray-300">—</span>
                  ) : (
                    <span className="text-[9px] text-gray-300">·</span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Day Quick Inspector */}
      {selectedDay && (
        <div className="border-t border-gray-100 bg-gray-50/80 p-3.5 sm:p-4 text-xs animate-in fade-in duration-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="font-bold text-gray-900">
                {selectedDay.date}
              </span>
              {selectedDay.status === "DELIVERED" ||
              selectedDay.status === "PURCHASED" ? (
                <span className="inline-flex items-center rounded-md bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                  {activeLabel} · {selectedDay.quantity} L
                </span>
              ) : selectedDay.status === "SKIPPED" ? (
                <span className="inline-flex items-center rounded-md bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                  Skipped
                </span>
              ) : selectedDay.status === "CANCELLED" ? (
                <span className="inline-flex items-center rounded-md bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-800">
                  Cancelled
                </span>
              ) : (
                <span className="text-gray-500 font-medium">
                  {selectedDay.date > todayDate
                    ? "Future delivery date"
                    : "No record logged"}
                </span>
              )}
            </div>

            <button
              className="text-gray-400 hover:text-gray-600 font-bold px-1.5 py-0.5 cursor-pointer"
              onClick={() => setSelectedDay(null)}
              type="button"
            >
              ✕
            </button>
          </div>

          {/* Detailed entries for suppliers with multiple shifts/milk types or single customer entry */}
          {selectedDay.details && selectedDay.details.length > 0 ? (
            <div className="mt-2.5 space-y-1.5 border-t border-gray-200/60 pt-2">
              {selectedDay.details.map((d, idx) => (
                <div
                  className="flex items-center justify-between text-gray-600"
                  key={idx}
                >
                  <span className="font-medium">
                    {d.milkType === "BUFFALO" ? "Buffalo Milk" : "Cow Milk"}{" "}
                    ({d.status.toLowerCase()}): {formatDecimal(d.quantity)} L @ ₹
                    {formatDecimal(d.unitPrice)}/L
                  </span>
                  <span className="font-bold text-gray-900">
                    {formatCurrency(d.amount)}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            selectedDay.amount &&
            Number(selectedDay.amount) > 0 && (
              <div className="mt-1.5 flex items-center justify-between text-gray-600">
                <span>
                  {selectedDay.milkType
                    ? `${selectedDay.milkType === "BUFFALO" ? "Buffalo" : "Cow"} Milk: `
                    : ""}
                  {formatDecimal(selectedDay.quantity || 0)} L @ ₹
                  {formatDecimal(selectedDay.unitPrice || 0)}/L
                </span>
                <span className="font-bold text-gray-900">
                  {formatCurrency(selectedDay.amount)}
                </span>
              </div>
            )
          )}
        </div>
      )}

      {/* Legend Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 bg-white px-4 py-2.5 text-[11px] text-gray-500 font-medium">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-emerald-500" />
            {activeLabel}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-amber-500" />
            Skipped
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-gray-300" />
            No Entry
          </span>
        </div>
        <span className="text-[10px] text-gray-400">
          Tap any day to view details
        </span>
      </div>
    </Card>
  );
}
