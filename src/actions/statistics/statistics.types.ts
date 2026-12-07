import type { ActionResponse } from "@/actions/types";
import type { SortDirection } from "@/lib/pagination";
import type { StatisticsRange } from "@/lib/statistics-utils";

export type { ActionResponse };

export type StatisticsBreakdownSort = "period" | "litres" | "amount";
export type CombinedBreakdownSort =
  | "period"
  | "purchasedLitres"
  | "soldLitres"
  | "grossProfit";

export type StatisticsFilters = {
  range: StatisticsRange;
  shift: "ALL" | "MORNING" | "EVENING";
  milkType: "ALL" | "COW" | "BUFFALO";
  query?: string;
};

export type BreakdownPageOptions<TSort extends string = StatisticsBreakdownSort> = {
  page: number;
  pageSize: number;
  sort: TSort;
  direction: SortDirection;
};

export type BreakdownRow = {
  period: string;
  litres: string;
  amount: string;
};

export type PaginatedBreakdown<TRow = BreakdownRow> = {
  rows: TRow[];
  total: number;
  page: number;
};

export type CombinedBreakdownRow = {
  period: string;
  purchasedLitres: string;
  soldLitres: string;
  grossProfit: string;
};
