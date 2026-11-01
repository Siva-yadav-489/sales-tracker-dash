"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { GenerateInvoicesForm } from "@/components/billing/generate-invoices-form";
import { InvoiceTable } from "@/components/billing/invoice-table";
import { SubTabs } from "@/components/navigation/sub-tabs";
import { Card } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { SubmitArrow } from "@/components/ui/submit-arrow";
import { billingPeriod, indiaBusinessDate } from "@/lib/billing-utils";
import type { BillingActionState } from "@/app/billing/actions";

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
  generateCustomerAction: (state: BillingActionState, formData: FormData) => Promise<BillingActionState>;
  generateSupplierAction: (state: BillingActionState, formData: FormData) => Promise<BillingActionState>;
}

export function BillingView({
  initialTab,
  year,
  month,
  customerInvoices,
  supplierInvoices,
  generateCustomerAction,
  generateSupplierAction,
}: BillingViewProps) {
  const router = useRouter();
  const [tab, setTab] = useState<"customers" | "suppliers">(initialTab);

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
  const generateAction =
    tab === "customers" ? generateCustomerAction : generateSupplierAction;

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
          action="/billing"
          method="GET"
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
        <div className="mt-4 pt-4 border-t border-gray-100">
          <GenerateInvoicesForm
            action={generateAction}
            key={`${kind}-${year}-${month}`}
            month={month}
            year={year}
            disabled={!isPeriodClosed}
            disabledReason={
              !isPeriodClosed
                ? `Invoices for ${monthName} ${year} can be generated once the billing period ends.`
                : undefined
            }
          />
        </div>
      </Card>

      <Card className="p-0 overflow-hidden">
        <InvoiceTable
          currentMonth={month}
          currentTab={tab}
          currentYear={year}
          kind={kind}
          rows={activeInvoices}
        />
      </Card>
    </div>
  );
}
