"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CustomerDeliveryRow } from "@/components/daily-tracker/customer-delivery-row";
import { DailyTrackerSkeleton } from "@/components/daily-tracker/daily-tracker-skeleton";
import { DatePickerBar } from "@/components/daily-tracker/date-picker-bar";
import { SupplierPurchaseRow } from "@/components/daily-tracker/supplier-purchase-row";
import {
  ShiftToggle,
  type ShiftFilter,
} from "@/components/navigation/shift-toggle";
import { SubTabs } from "@/components/navigation/sub-tabs";
import { Card } from "@/components/ui/card";
import { formatDate } from "@/lib/format";
import type { CustomerTrackerRow, MissedTrackerDate } from "@/lib/customers";
import type { SupplierTrackerRow } from "@/lib/suppliers";

interface DailyTrackerViewProps {
  date: string;
  initialTab: "customers" | "suppliers";
  initialShift: ShiftFilter;
  customerRows: CustomerTrackerRow[];
  supplierRows: SupplierTrackerRow[];
  today?: string;
  missedCustomerDates?: MissedTrackerDate[];
  missedSupplierDates?: MissedTrackerDate[];
}

export function DailyTrackerView({
  date,
  initialTab,
  initialShift,
  customerRows,
  supplierRows,
  today,
  missedCustomerDates = [],
  missedSupplierDates = [],
}: DailyTrackerViewProps) {
  const router = useRouter();
  const [tab, setTab] = useState<"customers" | "suppliers">(initialTab);
  const [shift, setShift] = useState<ShiftFilter>(initialShift);
  const [isDatePending, startDateTransition] = useTransition();
  const [navigatingDate, setNavigatingDate] = useState<string | null>(null);

  function handleDateNavigate(url: string, newDate: string) {
    setNavigatingDate(newDate);
    startDateTransition(() => {
      router.push(url);
    });
  }

  function handleTabChange(newTab: string) {
    const nextTab = newTab === "suppliers" ? "suppliers" : "customers";
    setTab(nextTab);
    const qs = new URLSearchParams();
    qs.set("date", date);
    qs.set("tab", nextTab);
    if (shift !== "ALL") qs.set("shift", shift.toLowerCase());
    window.history.replaceState(null, "", `/daily-tracker?${qs.toString()}`);
  }

  function handleShiftChange(newShift: ShiftFilter) {
    setShift(newShift);
    const qs = new URLSearchParams();
    qs.set("date", date);
    qs.set("tab", tab);
    if (newShift !== "ALL") qs.set("shift", newShift.toLowerCase());
    window.history.replaceState(null, "", `/daily-tracker?${qs.toString()}`);
  }

  const filteredCustomerRows =
    shift === "ALL"
      ? customerRows
      : customerRows.filter((row) => row.timePreference === shift);

  const filteredSupplierRows =
    shift === "ALL"
      ? supplierRows
      : supplierRows.filter((row) => row.timePreference === shift);

  const isToday = today ? date === today : false;

  const customerDelivered = filteredCustomerRows.filter(
    (row) => row.deliveryStatus === "DELIVERED",
  ).length;
  const customerSkipped = filteredCustomerRows.filter(
    (row) => row.deliveryStatus === "SKIPPED",
  ).length;
  const customerMarked = customerDelivered + customerSkipped;
  const customerTotal = filteredCustomerRows.length;
  const isCustomerAllMarked =
    customerTotal > 0 && customerMarked === customerTotal;

  const supplierPurchased = filteredSupplierRows.filter(
    (row) => row.purchaseStatus === "PURCHASED",
  ).length;
  const supplierSkipped = filteredSupplierRows.filter(
    (row) => row.purchaseStatus === "SKIPPED",
  ).length;
  const supplierMarked = supplierPurchased + supplierSkipped;
  const supplierTotal = filteredSupplierRows.length;
  const isSupplierAllMarked =
    supplierTotal > 0 && supplierMarked === supplierTotal;

  const missedDates =
    tab === "customers" ? missedCustomerDates : missedSupplierDates;

  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
            Daily Delivery
          </h1>
        </div>

        {/* Shift Filter Toggle (All / Morning / Evening) - instant 0ms */}
        <ShiftToggle
          current={shift}
          showAll={true}
          onChange={handleShiftChange}
        />
      </div>

      {/* Segmented Control: Customers (Milk OUT) vs Suppliers (Milk IN) - instant 0ms */}
      <SubTabs
        current={tab}
        onChange={handleTabChange}
        items={[
          {
            id: "customers",
            label: `Customers (Milk OUT) · ${filteredCustomerRows.length}`,
          },
          {
            id: "suppliers",
            label: `Suppliers (Milk IN) · ${filteredSupplierRows.length}`,
          },
        ]}
      />

      {/* Date Picker Bar Card */}
      <Card className="p-4 sm:p-5">
        <DatePickerBar
          currentDate={date}
          currentShift={shift !== "ALL" ? shift.toLowerCase() : undefined}
          currentTab={tab}
          isPending={isDatePending}
          onNavigate={handleDateNavigate}
        />
      </Card>

      {/* Warning Alert for missed tracking on previous days */}
      {missedDates.length > 0 && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50/90 p-4 sm:p-5 text-amber-950 shadow-xs animate-in fade-in">
          <div className="flex items-start">
            <div className="flex-1 min-w-0">
              <div className="flex items-start gap-3">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-amber-200 text-amber-900 font-bold text-sm">
                  ⚠️
                </span>
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <h3 className="font-bold text-xs sm:text-sm text-amber-950">
                    {tab === "customers"
                      ? "Missed Customer Delivery Tracking"
                      : "Missed Supplier Purchase Tracking"}
                  </h3>
                  <span className="text-[11px] font-semibold text-amber-800 bg-amber-200/60 rounded-full px-2.5 py-0.5">
                    {missedDates.length} previous day
                    {missedDates.length > 1 ? "s" : ""} missed
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 mt-3">
                {missedDates.map((m) => {
                  const isViewing = date === m.date;
                  return (
                    <button
                      key={m.date}
                      type="button"
                      onClick={() =>
                        handleDateNavigate(
                          `/daily-tracker?date=${m.date}&tab=${tab}${shift !== "ALL" ? `&shift=${shift.toLowerCase()}` : ""}`,
                          m.date,
                        )
                      }
                      className={
                        isViewing
                          ? "inline-flex items-center gap-1.5 rounded-xl border border-amber-600 bg-amber-600 px-3 py-1.5 text-xs font-bold text-white shadow-xs cursor-default"
                          : "inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 shadow-2xs hover:bg-amber-100 hover:border-amber-400 transition-colors cursor-pointer"
                      }
                      title={`Go to ${formatDate(m.date)}`}
                    >
                      <span>{formatDate(m.date)}</span>
                      <span
                        className={
                          isViewing
                            ? "text-amber-100 text-[11px] font-normal"
                            : "text-amber-700 text-[11px] font-medium"
                        }
                      >
                        ({m.totalRecorded}/{m.totalExpected})
                      </span>
                      {isViewing && (
                        <span className="rounded bg-amber-700/90 px-1 py-0.2 text-[10px] font-extrabold uppercase tracking-wider">
                          Viewing
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Description line above table */}
      <div className="flex items-center justify-between px-1 text-xs sm:text-sm text-gray-500 font-medium min-h-6">
        {isDatePending ? (
          <span className="flex items-center gap-2 text-emerald-700 font-semibold animate-pulse">
            <svg
              className="size-4 animate-spin text-emerald-600"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
                fill="currentColor"
              />
            </svg>
            Loading {tab === "customers" ? "deliveries" : "purchases"} for{" "}
            {formatDate(navigatingDate || date)}…
          </span>
        ) : (
          <span>
            {formatDate(date)} ·{" "}
            {tab === "customers" ? (
              customerTotal === 0 ? (
                <span className="font-medium text-gray-500">
                  No scheduled deliveries
                </span>
              ) : isCustomerAllMarked ? (
                <span className="font-semibold text-emerald-700">
                  {customerDelivered} delivered, {customerSkipped} skipped
                </span>
              ) : (
                <span className="font-semibold text-emerald-700">
                  {customerMarked}/{customerTotal}{" "}
                  {isToday ? "today's deliveries" : "deliveries"} marked
                </span>
              )
            ) : supplierTotal === 0 ? (
              <span className="font-medium text-gray-500">
                No scheduled collections
              </span>
            ) : isSupplierAllMarked ? (
              <span className="font-semibold text-emerald-700">
                {supplierPurchased} purchased, {supplierSkipped} skipped
              </span>
            ) : (
              <span className="font-semibold text-emerald-700">
                {supplierMarked}/{supplierTotal}{" "}
                {isToday ? "today's purchases" : "purchases"} marked
              </span>
            )}
          </span>
        )}
      </div>

      {/* Entries List Card or Loading Skeleton */}
      {isDatePending ? (
        <DailyTrackerSkeleton
          count={Math.max(
            4,
            Math.min(
              (tab === "customers"
                ? filteredCustomerRows.length
                : filteredSupplierRows.length) || 6,
              8,
            ),
          )}
        />
      ) : tab === "customers" ? (
        <Card className="overflow-visible">
          <div className="hidden bg-gray-50/80 px-4 sm:px-5 py-3 text-xs font-bold uppercase tracking-wider text-gray-500 rounded-t-2xl md:grid md:grid-cols-[1fr_130px_280px] md:gap-4 md:items-center">
            <span>Customer</span>
            <span className="text-center">Quantity (L)</span>
            <span className="text-left">Actions</span>
          </div>
          {filteredCustomerRows.map((row, index) => (
            <CustomerDeliveryRow
              customerId={row.customerId}
              customerName={row.customerName}
              date={date}
              defaultQuantity={row.defaultQuantity}
              deliveryQuantity={row.deliveryQuantity}
              deliveryStatus={row.deliveryStatus}
              milkType={row.milkType}
              isLastRow={index >= filteredCustomerRows.length - 2}
              key={`${row.customerId}-${date}`}
            />
          ))}
          {!filteredCustomerRows.length ? (
            <div className="px-4 py-12 text-center text-sm text-gray-500">
              <p className="font-semibold text-gray-700">
                No customers scheduled for this date and shift
              </p>
              <p className="text-xs text-gray-400 mt-1">
                Make sure active customers have valid subscriptions and matching
                delivery time.
              </p>
            </div>
          ) : null}
        </Card>
      ) : (
        <Card className="overflow-visible">
          <div className="hidden bg-gray-50/80 px-4 sm:px-5 py-3 text-xs font-bold uppercase tracking-wider text-gray-500 rounded-t-2xl md:grid md:grid-cols-[1fr_130px_280px] md:gap-4 md:items-center">
            <span>Supplier</span>
            <span className="text-center">Quantity (L)</span>
            <span className="text-left">Actions</span>
          </div>
          {filteredSupplierRows.map((row, index) => (
            <SupplierPurchaseRow
              date={date}
              defaultQuantity={row.defaultQuantity}
              key={`${row.supplierId}-${row.milkType}-${date}`}
              milkType={row.milkType}
              purchaseQuantity={row.purchaseQuantity}
              purchaseStatus={row.purchaseStatus}
              supplierId={row.supplierId}
              supplierName={row.supplierName}
              isLastRow={index >= filteredSupplierRows.length - 2}
            />
          ))}
          {!filteredSupplierRows.length ? (
            <div className="px-4 py-12 text-center text-sm text-gray-500">
              <p className="font-semibold text-gray-700">
                No suppliers scheduled for this date and shift
              </p>
              <p className="text-xs text-gray-400 mt-1">
                Make sure active suppliers have valid subscriptions and matching
                collection time.
              </p>
            </div>
          ) : null}
        </Card>
      )}
    </div>
  );
}
