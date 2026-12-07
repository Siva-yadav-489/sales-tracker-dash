import { StatisticsView } from "@/components/statistics/statistics-view";
import {
  DEFAULT_PAGE_SIZE,
  parseDirectionParam,
  parseMilkTypeParam,
  parsePageParam,
  parseShiftParam,
  parseSingleParam,
} from "@/lib/pagination";
import { requireSession } from "@/lib/require-session";
import {
  getCombinedStatisticsPage,
  getCustomerStatisticsPage,
  getSupplierStatisticsPage,
} from "@/actions/statistics/statistics.model";
import type {
  CombinedBreakdownSort,
  StatisticsBreakdownSort,
} from "@/actions/statistics/statistics.types";
import { statisticsRange } from "@/lib/statistics-utils";

function tabFrom(value: string | string[] | undefined) {
  return value === "suppliers" || value === "combined" ? value : "customers";
}

function parseBreakdownSort(
  value: string | undefined,
): StatisticsBreakdownSort {
  if (value === "litres" || value === "amount") return value;
  return "period";
}

function parseCombinedSort(value: string | undefined): CombinedBreakdownSort {
  if (
    value === "purchasedLitres" ||
    value === "soldLitres" ||
    value === "grossProfit"
  ) {
    return value;
  }
  return "period";
}

export default async function StatisticsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await requireSession();
  const params = await searchParams;
  const tab = tabFrom(params.tab);
  const range = statisticsRange(
    parseSingleParam(params.start),
    parseSingleParam(params.end),
  );
  const shift = parseShiftParam(params.shift);
  const milkType = parseMilkTypeParam(params.milkType);

  const dPage = parsePageParam(params.dPage);
  const mPage = parsePageParam(params.mPage);
  const dDir = parseDirectionParam(params.dDir, "desc");
  const mDir = parseDirectionParam(params.mDir, "desc");

  const filters = { range, shift, milkType };

  if (tab === "suppliers") {
    const dSort = parseBreakdownSort(parseSingleParam(params.dSort));
    const mSort = parseBreakdownSort(parseSingleParam(params.mSort));
    const supplierStats = await getSupplierStatisticsPage(
      filters,
      {
        page: dPage,
        pageSize: DEFAULT_PAGE_SIZE,
        sort: dSort,
        direction: dDir,
      },
      {
        page: mPage,
        pageSize: DEFAULT_PAGE_SIZE,
        sort: mSort,
        direction: mDir,
      },
      session.user.id,
    );

    return (
      <main className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 py-6 sm:gap-6 sm:p-6 md:p-8">
        <StatisticsView
          dailyDir={dDir}
          dailySort={dSort}
          milkType={milkType}
          monthlyDir={mDir}
          monthlySort={mSort}
          pageSize={DEFAULT_PAGE_SIZE}
          range={range}
          shift={shift}
          supplierStats={supplierStats}
          tab={tab}
        />
      </main>
    );
  }

  if (tab === "combined") {
    const dSort = parseCombinedSort(parseSingleParam(params.dSort));
    const mSort = parseCombinedSort(parseSingleParam(params.mSort));
    const combinedStats = await getCombinedStatisticsPage(
      filters,
      {
        page: dPage,
        pageSize: DEFAULT_PAGE_SIZE,
        sort: dSort,
        direction: dDir,
      },
      {
        page: mPage,
        pageSize: DEFAULT_PAGE_SIZE,
        sort: mSort,
        direction: mDir,
      },
      session.user.id,
    );

    return (
      <main className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 py-6 sm:gap-6 sm:p-6 md:p-8">
        <StatisticsView
          combinedStats={combinedStats}
          dailyDir={dDir}
          dailySort={dSort}
          milkType={milkType}
          monthlyDir={mDir}
          monthlySort={mSort}
          pageSize={DEFAULT_PAGE_SIZE}
          range={range}
          shift={shift}
          tab={tab}
        />
      </main>
    );
  }

  const dSort = parseBreakdownSort(parseSingleParam(params.dSort));
  const mSort = parseBreakdownSort(parseSingleParam(params.mSort));
  const customerStats = await getCustomerStatisticsPage(
    filters,
    { page: dPage, pageSize: DEFAULT_PAGE_SIZE, sort: dSort, direction: dDir },
    { page: mPage, pageSize: DEFAULT_PAGE_SIZE, sort: mSort, direction: mDir },
    session.user.id,
  );

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 py-6 sm:gap-6 sm:p-6 md:p-8">
      <StatisticsView
        customerStats={customerStats}
        dailyDir={dDir}
        dailySort={dSort}
        milkType={milkType}
        monthlyDir={mDir}
        monthlySort={mSort}
        pageSize={DEFAULT_PAGE_SIZE}
        range={range}
        shift={shift}
        tab={tab}
      />
    </main>
  );
}
