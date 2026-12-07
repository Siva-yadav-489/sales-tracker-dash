"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CustomerDeliveryRow } from "@/components/daily-tracker/customer-delivery-row";
import { DatePickerBar } from "@/components/daily-tracker/date-picker-bar";
import { SupplierPurchaseRow } from "@/components/daily-tracker/supplier-purchase-row";
import {
  ShiftToggle,
  type ShiftFilter,
} from "@/components/navigation/shift-toggle";
import { SubTabs } from "@/components/navigation/sub-tabs";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  FilterSort,
  type FilterGroup,
  type SortOption,
} from "@/components/ui/filter-sort";
import { PaginationBar } from "@/components/ui/pagination-bar";
import { SubmitArrow } from "@/components/ui/submit-arrow";
import { formatDate } from "@/lib/format";
import { DEFAULT_PAGE_SIZE } from "@/lib/pagination";
import type {
  CustomerTrackerRow,
  MissedTrackerDate,
  TrackerSort,
} from "@/actions/customers/customers.types";
import type { SupplierTrackerRow } from "@/actions/suppliers/suppliers.types";

interface DailyTrackerCounts {
  total: number;
  deliveredCount?: number;
  purchasedCount?: number;
  skippedCount: number;
  markedCount: number;
}

interface DailyTrackerViewProps {
  date: string;
  tab: "customers" | "suppliers";
  shift: ShiftFilter;
  status: string;
  milkType: string;
  sort: TrackerSort;
  direction: "asc" | "desc";
  query: string;
  page: number;
  pageSize?: number;
  filteredTotal: number;
  customerRows: CustomerTrackerRow[];
  supplierRows: SupplierTrackerRow[];
  customerCounts: DailyTrackerCounts;
  supplierCounts: DailyTrackerCounts;
  today?: string;
  missedDates?: MissedTrackerDate[];
}

export function DailyTrackerView({
  date,
  tab,
  shift,
  status,
  milkType,
  sort,
  direction,
  query: initialQuery,
  page,
  pageSize = DEFAULT_PAGE_SIZE,
  filteredTotal,
  customerRows,
  supplierRows,
  customerCounts,
  supplierCounts,
  today,
  missedDates = [],
}: DailyTrackerViewProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [queryInput, setQueryInput] = useState(initialQuery);
  const [navigatingDate, setNavigatingDate] = useState<string | null>(null);

  function updateParams(updates: Record<string, string | null>) {
    const params = new URLSearchParams();
    params.set("date", date);
    params.set("tab", tab);

    if (shift !== "ALL") params.set("shift", shift.toLowerCase());
    if (status !== "ALL") params.set("status", status);
    if (milkType !== "ALL") params.set("milkType", milkType.toLowerCase());
    if (initialQuery.trim()) params.set("q", initialQuery.trim());
    if (sort !== "name") params.set("sort", sort);
    if (direction !== "asc") params.set("direction", direction);
    if (page > 1) params.set("page", String(page));

    for (const [key, value] of Object.entries(updates)) {
      if (value === null || value === "") {
        params.delete(key);
      } else {
        params.set(key, value);
      }
    }

    const qs = params.toString();
    startTransition(() => {
      router.push(`/daily-tracker?${qs}`, { scroll: false });
    });
  }

  function handleDateNavigate(url: string, newDate: string) {
    setNavigatingDate(newDate);
    startTransition(() => {
      router.push(url);
    });
  }

  function handleTabChange(newTab: string) {
    const nextTab = newTab === "suppliers" ? "suppliers" : "customers";
    updateParams({ tab: nextTab, page: null, status: null });
  }

  function handleShiftChange(newShift: ShiftFilter) {
    updateParams({
      shift: newShift === "ALL" ? null : newShift.toLowerCase(),
      page: null,
    });
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    updateParams({ q: queryInput.trim() || null, page: null });
  }

  function handleSearchClear() {
    setQueryInput("");
    updateParams({ q: null, page: null });
  }

  const isToday = today ? date === today : false;
  const isCustomerTab = tab === "customers";
  const activeCounts = isCustomerTab ? customerCounts : supplierCounts;

  const totalInShift = activeCounts.total;
  const markedInShift = activeCounts.markedCount;
  const skippedInShift = activeCounts.skippedCount;
  const completedInShift = isCustomerTab
    ? (activeCounts.deliveredCount ?? 0)
    : (activeCounts.purchasedCount ?? 0);
  const isAllMarked = totalInShift > 0 && markedInShift === totalInShift;

  const currentSortValue = `${sort}:${direction}`;

  const selectedStatuses = status && status !== "ALL" ? status.split(",") : [];
  const selectedMilks =
    milkType && milkType !== "ALL"
      ? milkType.split(",").map((m) => m.toUpperCase())
      : [];

  const trackerFilterGroups: FilterGroup[] = [
    {
      id: "status",
      label: "Status",
      options: [
        { value: "UNMARKED", label: "Unmarked" },
        { value: "MARKED", label: "Marked" },
        {
          value: isCustomerTab ? "DELIVERED" : "PURCHASED",
          label: isCustomerTab ? "Delivered" : "Purchased",
        },
        { value: "SKIPPED", label: "Skipped" },
      ],
      selectedValues: selectedStatuses,
    },
    {
      id: "milkType",
      label: "Milk Type",
      options: [
        { value: "COW", label: "Cow Milk" },
        { value: "BUFFALO", label: "Buffalo Milk" },
      ],
      selectedValues: selectedMilks,
    },
  ];

  const trackerSortOptions: SortOption[] = [
    { value: "name:asc", label: "Name (A–Z)" },
    { value: "name:desc", label: "Name (Z–A)" },
    { value: "quantity:desc", label: "Quantity (High–Low)" },
    { value: "quantity:asc", label: "Quantity (Low–High)" },
    { value: "status:asc", label: "Status (Unmarked First)" },
    { value: "status:desc", label: "Status (Marked First)" },
  ];

  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
            Daily Delivery
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 font-medium mt-0.5">
            Log milk deliveries and purchases with instant 25-item server
            pagination.
          </p>
        </div>

        {/* Shift Filter Toggle (All / Morning / Evening) */}
        <ShiftToggle
          current={shift}
          showAll={true}
          onChange={handleShiftChange}
        />
      </div>

      {/* Segmented Control: Customers (Milk OUT) vs Suppliers (Milk IN) */}
      <SubTabs
        current={tab}
        onChange={handleTabChange}
        items={[
          {
            id: "customers",
            label: `Customers (Milk OUT) · ${customerCounts.total}`,
          },
          {
            id: "suppliers",
            label: `Suppliers (Milk IN) · ${supplierCounts.total}`,
          },
        ]}
      />

      {/* Date Picker Bar Card */}
      <Card className="p-4 sm:p-5">
        <DatePickerBar
          currentDate={date}
          currentShift={shift !== "ALL" ? shift.toLowerCase() : undefined}
          currentTab={tab}
          isPending={isPending}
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

      {/* Server-side Search & Filtering Toolbar */}
      <Card className="p-3 sm:p-4">
        <form
          className={`grid gap-2.5 sm:grid-cols-[1fr_auto] sm:items-center ${
            isPending ? "opacity-75" : ""
          }`}
          onSubmit={handleSearchSubmit}
        >
          <div className="flex gap-2">
            <div className="relative flex-1">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                  />
                </svg>
              </span>
              <Input
                className="pl-9 pr-8 min-w-0 flex-1 rounded-xl border-gray-200 text-sm"
                name="q"
                onChange={(e) => setQueryInput(e.target.value)}
                placeholder={
                  isCustomerTab
                    ? "Search customers by name or phone…"
                    : "Search suppliers by name or phone…"
                }
                value={queryInput}
              />
              {queryInput && (
                <button
                  aria-label="Clear search"
                  className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-gray-400 hover:text-gray-600 cursor-pointer"
                  onClick={handleSearchClear}
                  type="button"
                >
                  <svg
                    className="size-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      d="M6 18L18 6M6 6l12 12"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                    />
                  </svg>
                </button>
              )}
            </div>
            <SubmitArrow label="Search" />
          </div>

          {/* 2 Dropdowns: Filter (with Checkboxes & Clear) & Sort (with Icon & Highlight) */}
          <FilterSort
            currentSort={currentSortValue}
            defaultSort="name:asc"
            filterGroups={trackerFilterGroups}
            isPending={isPending}
            onApplyFilters={(selectedMap) => {
              const nextStatus = selectedMap.status?.length
                ? selectedMap.status.join(",")
                : null;
              const nextMilk = selectedMap.milkType?.length
                ? selectedMap.milkType.join(",").toLowerCase()
                : null;
              updateParams({
                status: nextStatus,
                milkType: nextMilk,
                page: null,
              });
            }}
            onClearFilters={() => {
              updateParams({
                status: null,
                milkType: null,
                page: null,
              });
            }}
            onSelectSort={(sortVal) => {
              const [nextSort, nextDir] = sortVal.split(":");
              updateParams({
                sort: nextSort === "name" ? null : nextSort,
                direction: nextDir === "desc" ? "desc" : null,
                page: null,
              });
            }}
            sortOptions={trackerSortOptions}
          />
        </form>
      </Card>

      {/* Progress & Status Description line above table */}
      <div className="flex items-center justify-between px-1 text-xs sm:text-sm text-gray-500 font-medium min-h-6">
        {isPending ? (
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
            {totalInShift === 0 ? (
              <span className="font-medium text-gray-500">
                {isCustomerTab
                  ? "No scheduled deliveries"
                  : "No scheduled collections"}
              </span>
            ) : isAllMarked ? (
              <span className="font-semibold text-emerald-700">
                {completedInShift} {isCustomerTab ? "delivered" : "purchased"},{" "}
                {skippedInShift} skipped
              </span>
            ) : (
              <span className="font-semibold text-emerald-700">
                {markedInShift}/{totalInShift}{" "}
                {isToday
                  ? isCustomerTab
                    ? "today's deliveries"
                    : "today's purchases"
                  : isCustomerTab
                    ? "deliveries"
                    : "purchases"}{" "}
                marked
              </span>
            )}
            {filteredTotal !== totalInShift ? (
              <span className="text-gray-400 font-normal ml-1">
                ({filteredTotal} matching filters)
              </span>
            ) : null}
          </span>
        )}
      </div>

      {/* Entries List Card with smooth transition opacity */}
      <div
        className={`transition-opacity duration-150 ${
          isPending ? "opacity-60 pointer-events-none" : "opacity-100"
        }`}
      >
        {isCustomerTab ? (
          <Card className="overflow-visible p-0">
          <div className="hidden bg-gray-50/80 px-4 sm:px-5 py-3 text-xs font-bold uppercase tracking-wider text-gray-500 rounded-t-2xl md:grid md:grid-cols-[1fr_130px_280px] md:gap-4 md:items-center">
            <span>Customer</span>
            <span className="text-center">Quantity (L)</span>
            <span className="text-left">Actions</span>
          </div>
          {customerRows.map((row, index) => (
            <CustomerDeliveryRow
              customerId={row.customerId}
              customerName={row.customerName}
              date={date}
              defaultQuantity={row.defaultQuantity}
              deliveryQuantity={row.deliveryQuantity}
              deliveryStatus={row.deliveryStatus}
              milkType={row.milkType}
              isLastRow={index >= customerRows.length - 2}
              key={`${row.customerId}-${date}`}
            />
          ))}
          {!customerRows.length ? (
            <div className="px-4 py-12 text-center text-sm text-gray-500">
              <p className="font-semibold text-gray-700">
                No customer deliveries match your current filters
              </p>
              <p className="text-xs text-gray-400 mt-1">
                Try clearing your search query, status, or shift filter.
              </p>
            </div>
          ) : null}

          {/* Server-Side Pagination Bar */}
          <PaginationBar
            itemLabel="deliveries"
            onPageChange={(nextPage) =>
              updateParams({ page: String(nextPage) })
            }
            page={page}
            pageSize={pageSize}
            total={filteredTotal}
          />
        </Card>
      ) : (
        <Card className="overflow-visible p-0">
          <div className="hidden bg-gray-50/80 px-4 sm:px-5 py-3 text-xs font-bold uppercase tracking-wider text-gray-500 rounded-t-2xl md:grid md:grid-cols-[1fr_130px_280px] md:gap-4 md:items-center">
            <span>Supplier</span>
            <span className="text-center">Quantity (L)</span>
            <span className="text-left">Actions</span>
          </div>
          {supplierRows.map((row, index) => (
            <SupplierPurchaseRow
              date={date}
              defaultQuantity={row.defaultQuantity}
              key={`${row.supplierId}-${row.milkType}-${date}`}
              milkType={row.milkType}
              purchaseQuantity={row.purchaseQuantity}
              purchaseStatus={row.purchaseStatus}
              supplierId={row.supplierId}
              supplierName={row.supplierName}
              isLastRow={index >= supplierRows.length - 2}
            />
          ))}
          {!supplierRows.length ? (
            <div className="px-4 py-12 text-center text-sm text-gray-500">
              <p className="font-semibold text-gray-700">
                No supplier purchases match your current filters
              </p>
              <p className="text-xs text-gray-400 mt-1">
                Try clearing your search query, status, or shift filter.
              </p>
            </div>
          ) : null}

          {/* Server-Side Pagination Bar */}
          <PaginationBar
            itemLabel="purchases"
            onPageChange={(nextPage) =>
              updateParams({ page: String(nextPage) })
            }
            page={page}
            pageSize={pageSize}
            total={filteredTotal}
          />
        </Card>
      )}
      </div>
    </div>
  );
}
