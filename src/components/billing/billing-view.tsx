"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { GenerateInvoicesForm } from "@/components/billing/generate-invoices-form";
import { InvoiceTable } from "@/components/billing/invoice-table";
import { SubTabs } from "@/components/navigation/sub-tabs";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  FilterSort,
  type FilterGroup,
  type SortOption,
} from "@/components/ui/filter-sort";
import { Select } from "@/components/ui/select";
import { SubmitArrow } from "@/components/ui/submit-arrow";
import { billingPeriod, indiaBusinessDate } from "@/lib/billing-utils";
import type { BillingActionState } from "@/app/actions/billing/actions";
import type { InvoiceTableRow, MissingDailyRecordsSummary } from "@/lib/billing";
import {
  DEFAULT_PAGE_SIZE,
  type InvoicePaymentTypeFilter,
  type InvoiceSort,
  type InvoiceStatusFilter,
  type SortDirection,
} from "@/lib/pagination";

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

const SHORT_MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

interface BillingViewProps {
  tab: "customers" | "suppliers";
  year: number;
  month: number;
  customerCount: number;
  supplierCount: number;
  rows: InvoiceTableRow[];
  page: number;
  pageSize?: number;
  filteredTotal: number;
  query: string;
  statuses: InvoiceStatusFilter[];
  paymentTypes: InvoicePaymentTypeFilter[];
  sort: InvoiceSort;
  direction: SortDirection;
  generateAllAction: (state: BillingActionState, formData: FormData) => Promise<BillingActionState>;
  missingRecords: MissingDailyRecordsSummary;
  allInvoicesGenerated?: boolean;
}

export function BillingView({
  tab,
  year,
  month,
  customerCount,
  supplierCount,
  rows,
  page,
  pageSize = DEFAULT_PAGE_SIZE,
  filteredTotal,
  query,
  statuses,
  paymentTypes,
  sort,
  direction,
  generateAllAction,
  missingRecords,
  allInvoicesGenerated = false,
}: BillingViewProps) {
  const router = useRouter();
  const [isGenerating, setIsGenerating] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [queryInput, setQueryInput] = useState(query);
  const [prevQuery, setPrevQuery] = useState(query);

  if (prevQuery !== query) {
    setPrevQuery(query);
    setQueryInput(query);
  }

  function updateParams(updates: Record<string, string | null>) {
    const params = new URLSearchParams();
    params.set("tab", tab);
    params.set("year", String(year));
    params.set("month", String(month));
    if (query) params.set("q", query);
    if (statuses.length > 0) params.set("status", statuses.join(","));
    if (paymentTypes.length > 0) params.set("paymentType", paymentTypes.join(","));
    if (sort !== "partyName") params.set("sort", sort);
    if (direction !== "asc") params.set("direction", direction);
    if (page > 1) params.set("page", String(page));

    for (const [key, value] of Object.entries(updates)) {
      if (value === null || value === "") {
        params.delete(key);
      } else {
        params.set(key, value);
      }
    }

    startTransition(() => {
      router.push(`/billing?${params.toString()}`, { scroll: false });
    });
  }

  function navigatePeriod(newMonth: number, newYear: number, currentTab = tab) {
    const qs = new URLSearchParams();
    qs.set("tab", currentTab);
    qs.set("year", String(newYear));
    qs.set("month", String(newMonth));
    startTransition(() => {
      router.push(`/billing?${qs.toString()}`);
    });
  }

  function handleTabChange(id: string) {
    const nextTab = id === "suppliers" ? "suppliers" : "customers";
    const qs = new URLSearchParams();
    qs.set("tab", nextTab);
    qs.set("year", String(year));
    qs.set("month", String(month));
    startTransition(() => {
      router.push(`/billing?${qs.toString()}`);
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

  function handleSortChange(sortKey: InvoiceSort) {
    const isActive = sort === sortKey;
    const nextDir = isActive && direction === "asc" ? "desc" : "asc";
    updateParams({
      sort: sortKey === "partyName" && nextDir === "asc" ? null : sortKey,
      direction: nextDir === "desc" ? "desc" : null,
      page: null,
    });
  }

  function handleClearFilters() {
    setQueryInput("");
    updateParams({
      q: null,
      status: null,
      paymentType: null,
      sort: null,
      direction: null,
      page: null,
    });
  }

  const kind = tab === "customers" ? "customer" : "supplier";
  const period = billingPeriod(year, month);
  const isPeriodClosed = period.end < indiaBusinessDate();
  const monthName = MONTH_NAMES[month - 1];

  const hasFilters = Boolean(
    query ||
      statuses.length > 0 ||
      paymentTypes.length > 0 ||
      sort !== "partyName" ||
      direction !== "asc",
  );

  const totalForCurrentTab = tab === "customers" ? customerCount : supplierCount;
  const currentSortValue = `${sort}:${direction}`;

  const billingFilterGroups: FilterGroup[] = [
    {
      id: "status",
      label: "Invoice Status",
      selectedValues: statuses,
      options: [
        { value: "ISSUED", label: "Unpaid" },
        { value: "PAID", label: "Paid" },
        { value: "OVERDUE", label: "Overdue" },
        { value: "CANCELLED", label: "Cancelled" },
      ],
    },
    {
      id: "paymentType",
      label: "Payment Method",
      selectedValues: paymentTypes,
      options: [
        { value: "CASH", label: "Cash" },
        { value: "UPI", label: "UPI" },
      ],
    },
  ];

  const billingSortOptions: SortOption[] = [
    { value: "partyName:asc", label: "Name (A–Z)" },
    { value: "partyName:desc", label: "Name (Z–A)" },
    { value: "amount:desc", label: "Amount (High–Low)" },
    { value: "amount:asc", label: "Amount (Low–High)" },
    { value: "billableDays:desc", label: "Billable Days (High–Low)" },
    { value: "billableDays:asc", label: "Billable Days (Low–High)" },
    { value: "status:asc", label: "Status" },
    { value: "paidAt:desc", label: "Paid Date (Newest)" },
  ];

  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
            Billing &amp; Statements
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 font-medium mt-0.5">
            Billing Period:{" "}
            <span className="font-bold text-gray-900">
              {monthName} {year}
            </span>{" "}
            ·{" "}
            {tab === "customers"
              ? "Customer invoices & delivery receivables"
              : "Supplier invoices & purchase payables"}
          </p>
        </div>
      </div>

      {/* Segmented Control - lightweight tab count badges */}
      <SubTabs
        current={tab}
        onChange={handleTabChange}
        items={[
          {
            id: "customers",
            label: `Customer Invoices (${customerCount})`,
          },
          {
            id: "suppliers",
            label: `Supplier Invoices (${supplierCount})`,
          },
        ]}
      />

      {/* Period Selection & Generation Card */}
      <Card className="p-3.5 sm:p-5">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const form = e.currentTarget;
            const monthEl = form.elements.namedItem("month") as HTMLSelectElement | null;
            const yearEl = form.elements.namedItem("year") as HTMLInputElement | null;
            const monthVal = monthEl ? Number(monthEl.value) : month;
            const yearVal = yearEl ? Number(yearEl.value) : year;
            navigatePeriod(monthVal, yearVal);
          }}
          className="grid grid-cols-[1fr_76px_auto] sm:flex sm:flex-wrap items-end gap-2 sm:gap-3"
        >
          <input name="tab" type="hidden" value={tab} />
          <div className="grid gap-1 min-w-0">
            <label
              className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-gray-500 truncate"
              htmlFor="month"
            >
              Month
            </label>
            <Select
              defaultValue={month}
              id="month"
              name="month"
              className="rounded-xl border-gray-200 text-sm"
              onChange={(e) => navigatePeriod(Number(e.target.value), year)}
            >
              {MONTH_NAMES.map((name, index) => (
                <option key={index + 1} value={index + 1}>
                  {name}
                </option>
              ))}
            </Select>
          </div>
          <div className="grid gap-1 min-w-0">
            <label
              className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-gray-500 truncate"
              htmlFor="year"
            >
              Year
            </label>
            <input
              className="h-10 w-full rounded-xl border border-gray-200 bg-white px-2.5 text-sm font-semibold text-gray-900"
              defaultValue={year}
              id="year"
              max="9999"
              min="2000"
              name="year"
              type="number"
            />
          </div>
          <div className="shrink-0">
            <SubmitArrow label="Show invoices" />
          </div>
        </form>
        <div className="mt-4 pt-4 border-t border-gray-100 flex flex-col gap-3">
          {missingRecords.hasMissing ? (
            <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-4 sm:p-5 text-amber-900 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3.5">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                    <svg className="size-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                      />
                    </svg>
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-amber-950">
                      Unrecorded Daily Tracker Entries Detected
                    </h3>
                    <p className="text-xs sm:text-sm text-amber-800 mt-1 leading-relaxed">
                      {missingRecords.message}. All daily deliveries and purchases must be filled in the Daily Tracker before generating invoices for {monthName} {year}.
                    </p>
                  </div>
                </div>
                {missingRecords.earliestDate ? (
                  <Link
                    href={`/daily-tracker?date=${missingRecords.earliestDate}&tab=${missingRecords.earliestTab}`}
                    className="inline-flex items-center justify-center gap-1.5 shrink-0 px-4 py-2.5 text-xs font-bold rounded-xl bg-amber-600 text-white shadow-xs hover:bg-amber-700 transition-colors"
                  >
                    <span>Fill in Daily Tracker</span>
                    <span aria-hidden="true">→</span>
                  </Link>
                ) : null}
              </div>
            </div>
          ) : null}

          {!allInvoicesGenerated ? (
            <GenerateInvoicesForm
              action={generateAllAction}
              key={`all-${year}-${month}`}
              month={month}
              year={year}
              disabled={!isPeriodClosed || missingRecords.hasMissing}
              disabledReason={
                missingRecords.hasMissing
                  ? `Complete missing daily records in the Daily Tracker to generate invoices.`
                  : undefined
              }
              onPendingChange={setIsGenerating}
            />
          ) : (
            <div className="inline-flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200/80 px-3.5 py-2 text-xs font-semibold text-emerald-800 shadow-2xs">
              <svg className="size-4 text-emerald-600 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
              </svg>
              <span>All invoices generated for {SHORT_MONTH_NAMES[month - 1] ?? month} {year}</span>
            </div>
          )}
        </div>
      </Card>

      {/* Search & Filter Bar Card */}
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
                  tab === "customers"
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

          {/* 2 Dropdowns: Filter (with Checkboxes & Clear) & Sort (with 1-Tap Select) */}
          <FilterSort
            currentSort={currentSortValue}
            defaultSort="partyName:asc"
            filterGroups={billingFilterGroups}
            isPending={isPending}
            onApplyFilters={(selectedMap) => {
              const nextStatus = selectedMap.status?.length
                ? selectedMap.status.join(",")
                : null;
              const nextPayment = selectedMap.paymentType?.length
                ? selectedMap.paymentType.join(",")
                : null;
              updateParams({
                status: nextStatus,
                paymentType: nextPayment,
                page: null,
              });
            }}
            onClearFilters={handleClearFilters}
            onSelectSort={(sortVal) => {
              const [nextSort, nextDir] = sortVal.split(":");
              updateParams({
                sort: nextSort === "partyName" ? null : nextSort,
                direction: nextDir === "desc" ? "desc" : null,
                page: null,
              });
            }}
            sortOptions={billingSortOptions}
          />
        </form>
      </Card>

      {/* Progress & count description */}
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
            Updating invoices for {monthName} {year}…
          </span>
        ) : (
          <span>
            {monthName} {year} ·{" "}
            <span className="font-semibold text-gray-700">
              {filteredTotal} {tab === "customers" ? "customer" : "supplier"}{" "}
              {filteredTotal === 1 ? "invoice" : "invoices"}
            </span>
            {hasFilters && filteredTotal !== totalForCurrentTab ? (
              <span className="text-gray-400 font-normal ml-1">
                (filtered from {totalForCurrentTab} total)
              </span>
            ) : null}
          </span>
        )}
      </div>

      {/* Invoices Table Card */}
      <Card className="p-0 overflow-hidden">
        <InvoiceTable
          currentMonth={month}
          currentPaymentType={paymentTypes.join(",")}
          currentQuery={query}
          currentStatus={statuses.join(",")}
          currentTab={tab}
          currentYear={year}
          direction={direction}
          hasFilters={hasFilters}
          isLoading={isGenerating || isPending}
          kind={kind}
          onClearFilters={handleClearFilters}
          onPageChange={(nextPage) => updateParams({ page: String(nextPage) })}
          onSortChange={handleSortChange}
          page={page}
          pageSize={pageSize}
          rows={rows}
          sort={sort}
          total={filteredTotal}
        />
      </Card>
    </div>
  );
}
