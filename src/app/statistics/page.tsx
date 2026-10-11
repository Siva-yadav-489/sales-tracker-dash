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
    <main className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-3 py-4 sm:gap-6 sm:p-4 md:p-8">
      <div>
        <h1 className="text-xl font-semibold sm:text-2xl">Statistics</h1>
        <p className="text-xs text-zinc-600 sm:text-sm">
          Totals from actual daily records ({formatDate(range.start)} to {formatDate(range.end)}).
        </p>
      </div>
      <SubTabs
        current={tab}
        items={[
          { id: "customers", label: "Customers", href: tabHref("customers", range.start, range.end) },
          { id: "suppliers", label: "Suppliers", href: tabHref("suppliers", range.start, range.end) },
          { id: "combined", label: "Combined", href: tabHref("combined", range.start, range.end) },
        ]}
      />
      <Card className="bg-blue-50 p-3 sm:p-4">
        <form className="flex flex-wrap items-end gap-2 sm:gap-3">
          <input name="tab" type="hidden" value={tab} />
          <div className="grid min-w-0 flex-1 gap-1">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium sm:text-sm" htmlFor="start">Start date</label>
              <span className="text-[11px] font-semibold text-zinc-700">{formatDate(range.start)}</span>
            </div>
            <DateInput defaultValue={range.start} id="start" name="start" />
          </div>
          <div className="grid min-w-0 flex-1 gap-1">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium sm:text-sm" htmlFor="end">End date</label>
              <span className="text-[11px] font-semibold text-zinc-700">{formatDate(range.end)}</span>
            </div>
            <DateInput defaultValue={range.end} id="end" name="end" />
          </div>
          <SubmitArrow label="Apply date range" />
        </form>
      </Card>
      {tab === "customers" ? (
        <section className="grid gap-4">
          <div>
            <h2 className="text-lg font-semibold sm:text-xl">Customers</h2>
            <p className="text-xs text-zinc-600 sm:text-sm">Sales from delivered daily records.</p>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-5">
            <MetricCard label="Active customers" value={customers.activeCustomers} />
            <MetricCard label="Litres sold" suffix=" L" value={customers.totalLitresSold} />
            <MetricCard label="Total sales" value={formatCurrency(customers.totalSales)} />
            <MetricCard label="Average litres/day" suffix=" L" value={customers.averageLitresPerDay} />
            <MetricCard label="Average sales price" value={`${formatCurrency(customers.averageSalesPrice)}/L`} />
          </div>
          <BreakdownTable amountLabel="Sales" rows={customers.topCustomers.map((row) => ({ period: row.name, litres: row.litres, amount: row.amount }))} title="Top customers" />
          <div className="grid gap-4 lg:grid-cols-2">
            <BreakdownTable amountLabel="Sales" rows={customers.daily} title="Daily sales" />
            <BreakdownTable amountLabel="Sales" rows={customers.monthly} title="Monthly sales" />
          </div>
        </section>
      ) : null}
      {tab === "suppliers" ? (
        <section className="grid gap-4">
          <div>
            <h2 className="text-lg font-semibold sm:text-xl">Suppliers</h2>
            <p className="text-xs text-zinc-600 sm:text-sm">Costs from purchased daily records.</p>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
            <MetricCard label="Active suppliers" value={suppliers.activeSuppliers} />
            <MetricCard label="Litres purchased" suffix=" L" value={suppliers.totalLitresPurchased} />
            <MetricCard label="Purchase cost" value={formatCurrency(suppliers.totalPurchaseCost)} />
            <MetricCard label="Average purchase price" value={`${formatCurrency(suppliers.averagePurchasePrice)}/L`} />
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <BreakdownTable amountLabel="Purchase cost" rows={suppliers.daily} title="Daily purchases" />
            <BreakdownTable amountLabel="Purchase cost" rows={suppliers.monthly} title="Monthly purchases" />
          </div>
        </section>
      ) : null}
      {tab === "combined" ? (
        <section className="grid gap-4">
          <div>
            <h2 className="text-lg font-semibold sm:text-xl">Combined</h2>
            <p className="text-xs text-zinc-600 sm:text-sm">Unsold booked quantity is not physical inventory.</p>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
            <MetricCard label="Purchased litres" suffix=" L" value={combined.purchasedLitres} />
            <MetricCard label="Sold litres" suffix=" L" value={combined.soldLitres} />
            <MetricCard label="Unsold booked quantity" suffix=" L" value={combined.unsoldBookedQuantity} />
            <MetricCard label="Sales revenue" value={formatCurrency(combined.salesRevenue)} />
            <MetricCard label="Purchase cost" value={formatCurrency(combined.purchaseCost)} />
            <MetricCard label="Gross profit" value={formatCurrency(combined.grossProfit)} />
            <MetricCard label="Average purchase price" value={`${formatCurrency(combined.averagePurchasePrice)}/L`} />
            <MetricCard label="Average sales price" value={`${formatCurrency(combined.averageSalesPrice)}/L`} />
          </div>
        </section>
      ) : null}
    </main>
  );
}
