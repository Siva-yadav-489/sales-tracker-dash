"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  BreakdownTable,
  CombinedBreakdownTable,
} from "@/components/statistics/breakdown-table";
import { MetricCard } from "@/components/statistics/metric-card";
import {
  ShiftToggle,
  type ShiftFilter,
} from "@/components/navigation/shift-toggle";
import { SubTabs } from "@/components/navigation/sub-tabs";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DateInput } from "@/components/ui/date-input";
import { Select } from "@/components/ui/select";
import { formatCurrency, formatDate } from "@/lib/format";
import { DEFAULT_PAGE_SIZE, type SortDirection } from "@/lib/pagination";
import type {
  getCombinedStatisticsPage,
  getCustomerStatisticsPage,
  getSupplierStatisticsPage,
} from "@/actions/statistics/statistics.model";
import type {
  CombinedBreakdownSort,
  StatisticsBreakdownSort,
} from "@/actions/statistics/statistics.types";

type CustomerStatsData = Awaited<ReturnType<typeof getCustomerStatisticsPage>>;
type SupplierStatsData = Awaited<ReturnType<typeof getSupplierStatisticsPage>>;
type CombinedStatsData = Awaited<ReturnType<typeof getCombinedStatisticsPage>>;

interface StatisticsViewProps {
  tab: "customers" | "suppliers" | "combined";
  range: { start: string; end: string };
  shift: ShiftFilter;
  milkType: "ALL" | "COW" | "BUFFALO";
  dailySort: string;
  dailyDir: SortDirection;
  monthlySort: string;
  monthlyDir: SortDirection;
  pageSize?: number;
  customerStats?: CustomerStatsData;
  supplierStats?: SupplierStatsData;
  combinedStats?: CombinedStatsData;
}

export function StatisticsView({
  tab,
  range,
  shift,
  milkType,
  dailySort,
  dailyDir,
  monthlySort,
  monthlyDir,
  pageSize = DEFAULT_PAGE_SIZE,
  customerStats,
  supplierStats,
  combinedStats,
}: StatisticsViewProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function buildUrl(updates: Record<string, string | null>, targetTab = tab) {
    const qs = new URLSearchParams();
    qs.set("tab", targetTab);
    qs.set("start", range.start);
    qs.set("end", range.end);

    if (shift !== "ALL") qs.set("shift", shift.toLowerCase());
    if (milkType !== "ALL") qs.set("milkType", milkType.toLowerCase());

    if (targetTab === tab) {
      const currentDPage =
        tab === "customers"
          ? customerStats?.daily.page
          : tab === "suppliers"
            ? supplierStats?.daily.page
            : combinedStats?.daily.page;
      const currentMPage =
        tab === "customers"
          ? customerStats?.monthly.page
          : tab === "suppliers"
            ? supplierStats?.monthly.page
            : combinedStats?.monthly.page;

      if (currentDPage && currentDPage > 1) qs.set("dPage", String(currentDPage));
      if (dailySort !== "period") qs.set("dSort", dailySort);
      if (dailyDir !== "desc") qs.set("dDir", dailyDir);

      if (currentMPage && currentMPage > 1) qs.set("mPage", String(currentMPage));
      if (monthlySort !== "period") qs.set("mSort", monthlySort);
      if (monthlyDir !== "desc") qs.set("mDir", monthlyDir);
    }

    for (const [key, value] of Object.entries(updates)) {
      if (value === null || value === "") {
        qs.delete(key);
      } else {
        qs.set(key, value);
      }
    }

    return `/statistics?${qs.toString()}`;
  }

  function navigateWith(updates: Record<string, string | null>, targetTab = tab) {
    const url = buildUrl(updates, targetTab);
    startTransition(() => {
      router.push(url, { scroll: false });
    });
  }

  function handleTabChange(id: string) {
    const nextTab = id === "suppliers" || id === "combined" ? id : "customers";
    navigateWith({}, nextTab);
  }

  function handleApplyFilters(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const start = (formData.get("start") as string)?.trim() || range.start;
    const end = (formData.get("end") as string)?.trim() || range.end;

    navigateWith({
      start,
      end,
      dPage: null,
      mPage: null,
    });
  }

  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
            Business Reports &amp; Analytics
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 font-medium mt-0.5">
            Calculated from daily delivery and purchase records (
            {formatDate(range.start)} to {formatDate(range.end)}).
          </p>
        </div>

        <ShiftToggle
          current={shift}
          onChange={(nextShift) =>
            navigateWith({
              shift: nextShift === "ALL" ? null : nextShift.toLowerCase(),
              dPage: null,
              mPage: null,
            })
          }
          showAll={true}
        />
      </div>

      {/* Segmented Control */}
      <SubTabs
        current={tab}
        onChange={handleTabChange}
        items={[
          { id: "customers", label: "Customers" },
          { id: "suppliers", label: "Suppliers" },
          { id: "combined", label: "Combined Overview" },
        ]}
      />

      {/* Server-side Date Range & Filters Form */}
      <Card className="p-3.5 sm:p-5">
        <form
          onSubmit={handleApplyFilters}
          className="flex flex-col gap-3"
        >
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3">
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
            <div className="grid gap-1 min-w-0 col-span-2 sm:col-span-1">
              <label
                className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-gray-500 truncate"
                htmlFor="stats-milkType"
              >
                Milk Type
              </label>
              <Select
                disabled={isPending}
                id="stats-milkType"
                name="milkType"
                onChange={(e) => {
                  const val = e.target.value;
                  navigateWith({
                    milkType: val === "ALL" ? null : val.toLowerCase(),
                    dPage: null,
                    mPage: null,
                  });
                }}
                value={milkType}
              >
                <option value="ALL">All Milk</option>
                <option value="COW">Cow Milk</option>
                <option value="BUFFALO">Buffalo Milk</option>
              </Select>
            </div>
          </div>

          <div className="flex justify-end">
            <Button
              className="w-full sm:w-auto h-10 px-5 rounded-xl font-bold text-xs sm:text-sm transition-all"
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
                "Apply Filters"
              )}
            </Button>
          </div>
        </form>
      </Card>

      <div
        className={
          isPending
            ? "opacity-60 transition-opacity duration-200 pointer-events-none"
            : "transition-opacity duration-200"
        }
      >
        {tab === "customers" && customerStats ? (
          <section className="grid gap-4">
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
              <MetricCard
                label="Active Customers"
                value={customerStats.activeCustomers}
              />
              <MetricCard
                label="Litres Sold"
                suffix=" L"
                value={customerStats.totalLitresSold}
              />
              <MetricCard
                label="Total Sales"
                value={formatCurrency(customerStats.totalSales)}
              />
              <MetricCard
                label="Avg Litres / Day"
                suffix=" L"
                value={customerStats.averageLitresPerDay}
              />
              <MetricCard
                label="Avg Sales Price"
                value={`${formatCurrency(customerStats.averageSalesPrice)}/L`}
              />
            </div>
            <div className="grid gap-4 lg:grid-cols-2">
              <BreakdownTable
                amountLabel="Sales"
                direction={dailyDir}
                isPending={isPending}
                onPageChange={(nextPage) => navigateWith({ dPage: String(nextPage) })}
                onSortChange={(nextSort, nextDir) =>
                  navigateWith({ dSort: nextSort, dDir: nextDir, dPage: "1" })
                }
                page={customerStats.daily.page}
                pageSize={pageSize}
                rows={customerStats.daily.rows}
                sort={dailySort as StatisticsBreakdownSort}
                title="Daily Sales"
                total={customerStats.daily.total}
              />
              <BreakdownTable
                amountLabel="Sales"
                direction={monthlyDir}
                isPending={isPending}
                onPageChange={(nextPage) => navigateWith({ mPage: String(nextPage) })}
                onSortChange={(nextSort, nextDir) =>
                  navigateWith({ mSort: nextSort, mDir: nextDir, mPage: "1" })
                }
                page={customerStats.monthly.page}
                pageSize={pageSize}
                rows={customerStats.monthly.rows}
                sort={monthlySort as StatisticsBreakdownSort}
                title="Monthly Sales"
                total={customerStats.monthly.total}
              />
            </div>
          </section>
        ) : null}

        {tab === "suppliers" && supplierStats ? (
          <section className="grid gap-4">
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              <MetricCard
                label="Active Suppliers"
                value={supplierStats.activeSuppliers}
              />
              <MetricCard
                label="Litres Purchased"
                suffix=" L"
                value={supplierStats.totalLitresPurchased}
              />
              <MetricCard
                label="Purchase Cost"
                value={formatCurrency(supplierStats.totalPurchaseCost)}
              />
              <MetricCard
                label="Avg Purchase Price"
                value={`${formatCurrency(supplierStats.averagePurchasePrice)}/L`}
              />
            </div>
            <div className="grid gap-4 lg:grid-cols-2">
              <BreakdownTable
                amountLabel="Purchase cost"
                direction={dailyDir}
                isPending={isPending}
                onPageChange={(nextPage) => navigateWith({ dPage: String(nextPage) })}
                onSortChange={(nextSort, nextDir) =>
                  navigateWith({ dSort: nextSort, dDir: nextDir, dPage: "1" })
                }
                page={supplierStats.daily.page}
                pageSize={pageSize}
                rows={supplierStats.daily.rows}
                sort={dailySort as StatisticsBreakdownSort}
                title="Daily Purchases"
                total={supplierStats.daily.total}
              />
              <BreakdownTable
                amountLabel="Purchase cost"
                direction={monthlyDir}
                isPending={isPending}
                onPageChange={(nextPage) => navigateWith({ mPage: String(nextPage) })}
                onSortChange={(nextSort, nextDir) =>
                  navigateWith({ mSort: nextSort, mDir: nextDir, mPage: "1" })
                }
                page={supplierStats.monthly.page}
                pageSize={pageSize}
                rows={supplierStats.monthly.rows}
                sort={monthlySort as StatisticsBreakdownSort}
                title="Monthly Purchases"
                total={supplierStats.monthly.total}
              />
            </div>
          </section>
        ) : null}

        {tab === "combined" && combinedStats ? (
          <section className="grid gap-4">
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              <MetricCard
                label="Purchased Milk"
                suffix=" L"
                value={combinedStats.purchasedLitres}
              />
              <MetricCard
                label="Sold Milk"
                suffix=" L"
                value={combinedStats.soldLitres}
              />
              <MetricCard
                label="Unsold Stock"
                suffix=" L"
                value={combinedStats.unsoldBookedQuantity}
              />
              <MetricCard
                label="Gross Profit"
                value={formatCurrency(combinedStats.grossProfit)}
              />
            </div>
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              <MetricCard
                label="Total Purchase Cost"
                value={formatCurrency(combinedStats.purchaseCost)}
              />
              <MetricCard
                label="Total Sales Revenue"
                value={formatCurrency(combinedStats.salesRevenue)}
              />
              <MetricCard
                label="Avg Purchase Price"
                value={`${formatCurrency(combinedStats.averagePurchasePrice)}/L`}
              />
              <MetricCard
                label="Avg Sales Price"
                value={`${formatCurrency(combinedStats.averageSalesPrice)}/L`}
              />
            </div>
            <div className="grid gap-4 lg:grid-cols-2">
              <CombinedBreakdownTable
                direction={dailyDir}
                isPending={isPending}
                onPageChange={(nextPage) => navigateWith({ dPage: String(nextPage) })}
                onSortChange={(nextSort, nextDir) =>
                  navigateWith({ dSort: nextSort, dDir: nextDir, dPage: "1" })
                }
                page={combinedStats.daily.page}
                pageSize={pageSize}
                rows={combinedStats.daily.rows}
                sort={dailySort as CombinedBreakdownSort}
                title="Daily Combined Overview"
                total={combinedStats.daily.total}
              />
              <CombinedBreakdownTable
                direction={monthlyDir}
                isPending={isPending}
                onPageChange={(nextPage) => navigateWith({ mPage: String(nextPage) })}
                onSortChange={(nextSort, nextDir) =>
                  navigateWith({ mSort: nextSort, mDir: nextDir, mPage: "1" })
                }
                page={combinedStats.monthly.page}
                pageSize={pageSize}
                rows={combinedStats.monthly.rows}
                sort={monthlySort as CombinedBreakdownSort}
                title="Monthly Combined Overview"
                total={combinedStats.monthly.total}
              />
            </div>
          </section>
        ) : null}
      </div>
    </div>
  );
}
