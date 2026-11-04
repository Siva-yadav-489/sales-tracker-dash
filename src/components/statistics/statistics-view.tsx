"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { BreakdownTable } from "@/components/statistics/breakdown-table";
import { MetricCard } from "@/components/statistics/metric-card";
import { SubTabs } from "@/components/navigation/sub-tabs";
import { Card } from "@/components/ui/card";
import { DateInput } from "@/components/ui/date-input";
import { Button } from "@/components/ui/button";
import { formatCurrency, formatDate } from "@/lib/format";
import type {
  getCustomerStatistics,
  getSupplierStatistics,
  getCombinedStatistics,
} from "@/lib/statistics";

interface StatisticsViewProps {
  initialTab: "customers" | "suppliers" | "combined";
  range: { start: string; end: string };
  stats: {
    customers: Awaited<ReturnType<typeof getCustomerStatistics>>;
    suppliers: Awaited<ReturnType<typeof getSupplierStatistics>>;
    combined: Awaited<ReturnType<typeof getCombinedStatistics>>;
  };
}

export function StatisticsView({
  initialTab,
  range,
  stats,
}: StatisticsViewProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [tab, setTab] = useState<"customers" | "suppliers" | "combined">(
    initialTab,
  );

  function handleTabChange(id: string) {
    const nextTab = id === "suppliers" || id === "combined" ? id : "customers";
    setTab(nextTab);
    const qs = new URLSearchParams();
    qs.set("tab", nextTab);
    qs.set("start", range.start);
    qs.set("end", range.end);
    window.history.replaceState(null, "", `/statistics?${qs.toString()}`);
  }

  function handleApplyRange(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const start = (formData.get("start") as string)?.trim() || range.start;
    const end = (formData.get("end") as string)?.trim() || range.end;

    const qs = new URLSearchParams();
    qs.set("tab", tab);
    qs.set("start", start);
    qs.set("end", end);

    startTransition(() => {
      router.push(`/statistics?${qs.toString()}`, { scroll: false });
    });
  }

  const { customers, suppliers, combined } = stats;

  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <div>
        <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
          Business Reports &amp; Analytics
        </h1>
        <p className="text-xs sm:text-sm text-gray-500 font-medium mt-0.5">
          Calculated from daily delivery and purchase records (
          {formatDate(range.start)} to {formatDate(range.end)}).
        </p>
      </div>

      {/* Segmented Control - instant 0ms toggle */}
      <SubTabs
        current={tab}
        onChange={handleTabChange}
        items={[
          { id: "customers", label: "Customers" },
          { id: "suppliers", label: "Suppliers" },
          { id: "combined", label: "Combined Overview" },
        ]}
      />

      {/* Date Range Filter Form - SPA soft navigation */}
      <Card className="p-3.5 sm:p-5">
        <form
          onSubmit={handleApplyRange}
          className="flex flex-col gap-2.5 sm:flex-row sm:items-end sm:gap-3"
        >
          <input name="tab" type="hidden" value={tab} />
          <div className="grid grid-cols-2 gap-2 sm:gap-3 flex-1 min-w-0 w-full">
            <div className="grid gap-1 min-w-0">
              <label
                className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-gray-500 truncate"
                htmlFor="start"
              >
                Start Date
              </label>
              <DateInput
                defaultValue={range.start}
                id="start"
                name="start"
                className="rounded-xl border-gray-200 text-xs sm:text-sm px-2 sm:px-2.5 w-full min-w-0 [appearance:none] [-webkit-appearance:none]"
              />
            </div>
            <div className="grid gap-1 min-w-0">
              <label
                className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-gray-500 truncate"
                htmlFor="end"
              >
                End Date
              </label>
              <DateInput
                defaultValue={range.end}
                id="end"
                name="end"
                className="rounded-xl border-gray-200 text-xs sm:text-sm px-2 sm:px-2.5 w-full min-w-0 [appearance:none] [-webkit-appearance:none]"
              />
            </div>
          </div>
          <div className="shrink-0">
            <Button
              className="w-full sm:w-auto h-10 px-4 rounded-xl font-bold text-xs sm:text-sm transition-all"
              type="submit"
              disabled={isPending}
            >
              {isPending ? (
                <span className="flex items-center gap-1.5">
                  <svg className="size-3.5 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Applying...
                </span>
              ) : (
                "Apply Range"
              )}
            </Button>
          </div>
        </form>
      </Card>

      <div className={isPending ? "opacity-60 transition-opacity duration-200 pointer-events-none" : "transition-opacity duration-200"}>
        {tab === "customers" ? (
          <section className="grid gap-4">
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
              <MetricCard
                label="Active Customers"
                value={customers.activeCustomers}
              />
              <MetricCard
                label="Litres Sold"
                suffix=" L"
                value={customers.totalLitresSold}
              />
              <MetricCard
                label="Total Sales"
                value={formatCurrency(customers.totalSales)}
              />
              <MetricCard
                label="Avg Litres / Day"
                suffix=" L"
                value={customers.averageLitresPerDay}
              />
              <MetricCard
                label="Avg Sales Price"
                value={`${formatCurrency(customers.averageSalesPrice)}/L`}
              />
            </div>
            <div className="grid gap-4 lg:grid-cols-2">
              <BreakdownTable
                amountLabel="Sales"
                rows={customers.daily}
                title="Daily Sales"
              />
              <BreakdownTable
                amountLabel="Sales"
                rows={customers.monthly}
                title="Monthly Sales"
              />
            </div>
          </section>
        ) : null}

        {tab === "suppliers" ? (
          <section className="grid gap-4">
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              <MetricCard
                label="Active Suppliers"
                value={suppliers.activeSuppliers}
              />
              <MetricCard
                label="Litres Purchased"
                suffix=" L"
                value={suppliers.totalLitresPurchased}
              />
              <MetricCard
                label="Purchase Cost"
                value={formatCurrency(suppliers.totalPurchaseCost)}
              />
              <MetricCard
                label="Avg Purchase Price"
                value={`${formatCurrency(suppliers.averagePurchasePrice)}/L`}
              />
            </div>
            <div className="grid gap-4 lg:grid-cols-2">
              <BreakdownTable
                amountLabel="Purchase cost"
                rows={suppliers.daily}
                title="Daily Purchases"
              />
              <BreakdownTable
                amountLabel="Purchase cost"
                rows={suppliers.monthly}
                title="Monthly Purchases"
              />
            </div>
          </section>
        ) : null}

        {tab === "combined" ? (
          <section className="grid gap-4">
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              <MetricCard
                label="Purchased Milk"
                suffix=" L"
                value={combined.purchasedLitres}
              />
              <MetricCard
                label="Sold Milk"
                suffix=" L"
                value={combined.soldLitres}
              />
              <MetricCard
                label="Unsold Stock"
                suffix=" L"
                value={combined.unsoldBookedQuantity}
              />
              <MetricCard
                label="Gross Profit"
                value={formatCurrency(combined.grossProfit)}
              />
            </div>
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              <MetricCard
                label="Total Purchase Cost"
                value={formatCurrency(combined.purchaseCost)}
              />
              <MetricCard
                label="Total Sales Revenue"
                value={formatCurrency(combined.salesRevenue)}
              />
              <MetricCard
                label="Avg Purchase Price"
                value={`${formatCurrency(combined.averagePurchasePrice)}/L`}
              />
              <MetricCard
                label="Avg Sales Price"
                value={`${formatCurrency(combined.averageSalesPrice)}/L`}
              />
            </div>
          </section>
        ) : null}
      </div>
    </div>
  );
}
