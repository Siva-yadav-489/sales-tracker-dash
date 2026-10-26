import { BreakdownTable } from "@/components/statistics/breakdown-table";
import { MetricCard } from "@/components/statistics/metric-card";
import { SubTabs } from "@/components/navigation/sub-tabs";
import { Card } from "@/components/ui/card";
import { DateInput } from "@/components/ui/date-input";
import { SubmitArrow } from "@/components/ui/submit-arrow";
import { getStatistics } from "@/lib/statistics";
import { statisticsRange } from "@/lib/statistics-utils";
import { formatCurrency, formatDate } from "@/lib/format";
import { requireSession } from "@/lib/require-session";

function tabFrom(value: string | string[] | undefined) {
  return value === "suppliers" || value === "combined" ? value : "customers";
}

function tabHref(tab: string, start: string, end: string) {
  return `/statistics?tab=${tab}&start=${start}&end=${end}`;
}

export default async function StatisticsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireSession();
  const params = await searchParams;
  const range = statisticsRange(typeof params.start === "string" ? params.start : undefined, typeof params.end === "string" ? params.end : undefined);
  const tab = tabFrom(params.tab);
  const { customers, suppliers, combined } = await getStatistics(range);

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 py-6 sm:gap-6 sm:p-6 md:p-8">
      <div>
        <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
          Business Reports &amp; Analytics
        </h1>
        <p className="text-xs sm:text-sm text-gray-500 font-medium mt-0.5">
          Calculated from daily delivery and purchase records ({formatDate(range.start)} to {formatDate(range.end)}).
        </p>
      </div>

      <SubTabs
        current={tab}
        items={[
          { id: "customers", label: "Customers", href: tabHref("customers", range.start, range.end) },
          { id: "suppliers", label: "Suppliers", href: tabHref("suppliers", range.start, range.end) },
          { id: "combined", label: "Combined Overview", href: tabHref("combined", range.start, range.end) },
        ]}
      />

      <Card className="p-3.5 sm:p-5">
        <form className="grid grid-cols-[1fr_1fr_auto] sm:flex sm:flex-wrap items-end gap-2 sm:gap-3">
          <input name="tab" type="hidden" value={tab} />
          <div className="grid gap-1 min-w-0">
            <label className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-gray-500 truncate" htmlFor="start">
              Start Date
            </label>
            <DateInput defaultValue={range.start} id="start" name="start" className="rounded-xl border-gray-200 text-xs sm:text-sm px-2.5" />
          </div>
          <div className="grid gap-1 min-w-0">
            <label className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-gray-500 truncate" htmlFor="end">
              End Date
            </label>
            <DateInput defaultValue={range.end} id="end" name="end" className="rounded-xl border-gray-200 text-xs sm:text-sm px-2.5" />
          </div>
          <div className="shrink-0">
            <SubmitArrow label="Apply range" />
          </div>
        </form>
      </Card>

      {tab === "customers" ? (
        <section className="grid gap-4">
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
            <MetricCard label="Active Customers" value={customers.activeCustomers} />
            <MetricCard label="Litres Sold" suffix=" L" value={customers.totalLitresSold} />
            <MetricCard label="Total Sales" value={formatCurrency(customers.totalSales)} />
            <MetricCard label="Avg Litres / Day" suffix=" L" value={customers.averageLitresPerDay} />
            <MetricCard label="Avg Sales Price" value={`${formatCurrency(customers.averageSalesPrice)}/L`} />
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <BreakdownTable amountLabel="Sales" rows={customers.daily} title="Daily Sales" />
            <BreakdownTable amountLabel="Sales" rows={customers.monthly} title="Monthly Sales" />
          </div>
        </section>
      ) : null}

      {tab === "suppliers" ? (
        <section className="grid gap-4">
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            <MetricCard label="Active Suppliers" value={suppliers.activeSuppliers} />
            <MetricCard label="Litres Purchased" suffix=" L" value={suppliers.totalLitresPurchased} />
            <MetricCard label="Purchase Cost" value={formatCurrency(suppliers.totalPurchaseCost)} />
            <MetricCard label="Avg Purchase Price" value={`${formatCurrency(suppliers.averagePurchasePrice)}/L`} />
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <BreakdownTable amountLabel="Purchase cost" rows={suppliers.daily} title="Daily Purchases" />
            <BreakdownTable amountLabel="Purchase cost" rows={suppliers.monthly} title="Monthly Purchases" />
          </div>
        </section>
      ) : null}

      {tab === "combined" ? (
        <section className="grid gap-4">
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            <MetricCard label="Purchased Milk" suffix=" L" value={combined.purchasedLitres} />
            <MetricCard label="Sold Milk" suffix=" L" value={combined.soldLitres} />
            <MetricCard label="Booked Stock" suffix=" L" value={combined.unsoldBookedQuantity} />
            <MetricCard label="Gross Profit" value={formatCurrency(combined.grossProfit)} />
          </div>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            <MetricCard label="Total Purchase Cost" value={formatCurrency(combined.purchaseCost)} />
            <MetricCard label="Total Sales Revenue" value={formatCurrency(combined.salesRevenue)} />
            <MetricCard label="Avg Purchase Price" value={`${formatCurrency(combined.averagePurchasePrice)}/L`} />
            <MetricCard label="Avg Sales Price" value={`${formatCurrency(combined.averageSalesPrice)}/L`} />
          </div>
        </section>
      ) : null}
    </main>
  );
}
