"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { GenerateInvoicesForm } from "@/components/billing/generate-invoices-form";
import { InvoiceTable } from "@/components/billing/invoice-table";
import { SubTabs } from "@/components/navigation/sub-tabs";
import { Card } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { SubmitArrow } from "@/components/ui/submit-arrow";
import { billingPeriod, indiaBusinessDate } from "@/lib/billing-utils";
import type { BillingActionState } from "@/app/billing/actions";
import type { MissingDailyRecordsSummary } from "@/lib/billing";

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

type InvoiceRow = {
  invoice: {
    id: string;
    billingPeriodStart: string;
    billingPeriodEnd: string;
    billableDays: number;
    amount: string;
    status: "ISSUED" | "PAID" | "OVERDUE" | "CANCELLED";
    paymentType: "CASH" | "UPI" | null;
    paidAt: Date | null;
  };
  partyName: string;
};

interface BillingViewProps {
  initialTab: "customers" | "suppliers";
  year: number;
  month: number;
  customerInvoices: InvoiceRow[];
  supplierInvoices: InvoiceRow[];
  generateAllAction: (state: BillingActionState, formData: FormData) => Promise<BillingActionState>;
  missingRecords: MissingDailyRecordsSummary;
  allInvoicesGenerated?: boolean;
}

export function BillingView({
  initialTab,
  year,
  month,
  customerInvoices,
  supplierInvoices,
  generateAllAction,
  missingRecords,
  allInvoicesGenerated = false,
}: BillingViewProps) {
  const router = useRouter();
  const [tab, setTab] = useState<"customers" | "suppliers">(initialTab);
  const [isGenerating, setIsGenerating] = useState(false);

  function navigatePeriod(newMonth: number, newYear: number, currentTab = tab) {
    const qs = new URLSearchParams();
    qs.set("tab", currentTab);
    qs.set("year", String(newYear));
    qs.set("month", String(newMonth));
    router.push(`/billing?${qs.toString()}`);
  }

  function handleTabChange(id: string) {
    const nextTab = id === "suppliers" ? "suppliers" : "customers";
    setTab(nextTab);
    navigatePeriod(month, year, nextTab);
  }

  const kind = tab === "customers" ? "customer" : "supplier";
  const activeInvoices = tab === "customers" ? customerInvoices : supplierInvoices;

  const period = billingPeriod(year, month);
  const isPeriodClosed = period.end < indiaBusinessDate();
  const monthName = MONTH_NAMES[month - 1];

  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      {/* Header matching DudhHisaab */}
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

      {/* Segmented Control - instant 0ms client toggle */}
      <SubTabs
        current={tab}
        onChange={handleTabChange}
        items={[
          {
            id: "customers",
            label: `Customer Invoices (${customerInvoices.length})`,
          },
          {
            id: "suppliers",
            label: `Supplier Invoices (${supplierInvoices.length})`,
          },
        ]}
      />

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

      <Card className="p-0 overflow-hidden">
        <InvoiceTable
          currentMonth={month}
          currentTab={tab}
          currentYear={year}
          kind={kind}
          rows={activeInvoices}
          isLoading={isGenerating}
        />
      </Card>
    </div>
  );
}
