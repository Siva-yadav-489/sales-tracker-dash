"use client";

import { Card } from "@/components/ui/card";
import { PaginationBar } from "@/components/ui/pagination-bar";
import { formatCurrency, formatDateOrPeriod, formatDecimal } from "@/lib/format";
import { DEFAULT_PAGE_SIZE, type SortDirection } from "@/lib/pagination";
import type {
  BreakdownRow,
  CombinedBreakdownRow,
  CombinedBreakdownSort,
  StatisticsBreakdownSort,
} from "@/actions/statistics/statistics.types";

function SortHeaderButton({
  active,
  direction,
  label,
  onClick,
}: {
  active: boolean;
  direction: SortDirection;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      className="hover:text-gray-900 inline-flex items-center gap-1 cursor-pointer font-bold uppercase tracking-wider select-none"
      onClick={onClick}
      type="button"
    >
      <span>{label}</span>
      {active ? (direction === "asc" ? "↑" : "↓") : ""}
    </button>
  );
}

export function BreakdownTable({
  title,
  rows,
  amountLabel,
  page = 1,
  pageSize = DEFAULT_PAGE_SIZE,
  total,
  sort = "period",
  direction = "desc",
  onPageChange,
  onSortChange,
  isPending = false,
}: {
  title: string;
  rows: BreakdownRow[];
  amountLabel: string;
  page?: number;
  pageSize?: number;
  total?: number;
  sort?: StatisticsBreakdownSort;
  direction?: SortDirection;
  onPageChange?: (nextPage: number) => void;
  onSortChange?: (nextSort: StatisticsBreakdownSort, nextDir: SortDirection) => void;
  isPending?: boolean;
}) {
  const effectiveTotal = total ?? rows.length;

  function toggleSort(column: StatisticsBreakdownSort) {
    if (!onSortChange) return;
    const nextDir: SortDirection =
      sort === column && direction === "desc" ? "asc" : "desc";
    onSortChange(column, nextDir);
  }

  return (
    <Card className="overflow-hidden flex flex-col justify-between">
      <div>
        <div className="border-b border-gray-100 bg-gray-50/80 px-4 py-3 sm:px-5 flex items-center justify-between gap-2">
          <h3 className="font-heading font-bold text-sm text-gray-900">{title}</h3>
          <span className="text-[11px] font-semibold text-gray-500 tabular-nums">
            {effectiveTotal} {effectiveTotal === 1 ? "entry" : "entries"}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-gray-50/50 text-xs font-bold uppercase tracking-wider text-gray-500 border-b border-gray-100">
              <tr>
                <th className="px-3 py-2.5 sm:px-5 sm:py-3 whitespace-nowrap">
                  {onSortChange ? (
                    <SortHeaderButton
                      active={sort === "period"}
                      direction={direction}
                      label="Period"
                      onClick={() => toggleSort("period")}
                    />
                  ) : (
                    "Period"
                  )}
                </th>
                <th className="px-3 py-2.5 sm:px-5 sm:py-3 whitespace-nowrap">
                  {onSortChange ? (
                    <SortHeaderButton
                      active={sort === "litres"}
                      direction={direction}
                      label="Litres"
                      onClick={() => toggleSort("litres")}
                    />
                  ) : (
                    "Litres"
                  )}
                </th>
                <th className="px-3 py-2.5 sm:px-5 sm:py-3 whitespace-nowrap">
                  {onSortChange ? (
                    <SortHeaderButton
                      active={sort === "amount"}
                      direction={direction}
                      label={amountLabel}
                      onClick={() => toggleSort("amount")}
                    />
                  ) : (
                    amountLabel
                  )}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {rows.map((row) => (
                <tr className="hover:bg-gray-50/50 transition-colors" key={row.period}>
                  <td className="px-3 py-2.5 sm:px-5 sm:py-3 whitespace-nowrap font-medium text-gray-900">
                    {formatDateOrPeriod(row.period)}
                  </td>
                  <td className="px-3 py-2.5 sm:px-5 sm:py-3 whitespace-nowrap font-semibold text-gray-700 tabular-nums">
                    {formatDecimal(row.litres)} L
                  </td>
                  <td className="px-3 py-2.5 sm:px-5 sm:py-3 whitespace-nowrap font-bold text-gray-900 tabular-nums">
                    {formatCurrency(row.amount)}
                  </td>
                </tr>
              ))}
              {!rows.length ? (
                <tr>
                  <td className="px-4 py-8 text-center text-gray-500" colSpan={3}>
                    No activity matches your filters.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>

      {onPageChange ? (
        <PaginationBar
          isPending={isPending}
          itemLabel="periods"
          onPageChange={onPageChange}
          page={page}
          pageSize={pageSize}
          total={effectiveTotal}
        />
      ) : null}
    </Card>
  );
}

export function CombinedBreakdownTable({
  title,
  rows,
  page = 1,
  pageSize = DEFAULT_PAGE_SIZE,
  total,
  sort = "period",
  direction = "desc",
  onPageChange,
  onSortChange,
  isPending = false,
}: {
  title: string;
  rows: CombinedBreakdownRow[];
  page?: number;
  pageSize?: number;
  total?: number;
  sort?: CombinedBreakdownSort;
  direction?: SortDirection;
  onPageChange?: (nextPage: number) => void;
  onSortChange?: (nextSort: CombinedBreakdownSort, nextDir: SortDirection) => void;
  isPending?: boolean;
}) {
  const effectiveTotal = total ?? rows.length;

  function toggleSort(column: CombinedBreakdownSort) {
    if (!onSortChange) return;
    const nextDir: SortDirection =
      sort === column && direction === "desc" ? "asc" : "desc";
    onSortChange(column, nextDir);
  }

  return (
    <Card className="overflow-hidden flex flex-col justify-between">
      <div>
        <div className="border-b border-gray-100 bg-gray-50/80 px-4 py-3 sm:px-5 flex items-center justify-between gap-2">
          <h3 className="font-heading font-bold text-sm text-gray-900">{title}</h3>
          <span className="text-[11px] font-semibold text-gray-500 tabular-nums">
            {effectiveTotal} {effectiveTotal === 1 ? "entry" : "entries"}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-gray-50/50 text-xs font-bold uppercase tracking-wider text-gray-500 border-b border-gray-100">
              <tr>
                <th className="px-3 py-2.5 sm:px-4 sm:py-3 whitespace-nowrap">
                  <SortHeaderButton
                    active={sort === "period"}
                    direction={direction}
                    label="Period"
                    onClick={() => toggleSort("period")}
                  />
                </th>
                <th className="px-3 py-2.5 sm:px-4 sm:py-3 whitespace-nowrap">
                  <SortHeaderButton
                    active={sort === "purchasedLitres"}
                    direction={direction}
                    label="Bought (L)"
                    onClick={() => toggleSort("purchasedLitres")}
                  />
                </th>
                <th className="px-3 py-2.5 sm:px-4 sm:py-3 whitespace-nowrap">
                  <SortHeaderButton
                    active={sort === "soldLitres"}
                    direction={direction}
                    label="Sold (L)"
                    onClick={() => toggleSort("soldLitres")}
                  />
                </th>
                <th className="px-3 py-2.5 sm:px-4 sm:py-3 whitespace-nowrap">
                  <SortHeaderButton
                    active={sort === "grossProfit"}
                    direction={direction}
                    label="Profit"
                    onClick={() => toggleSort("grossProfit")}
                  />
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {rows.map((row) => (
                <tr className="hover:bg-gray-50/50 transition-colors" key={row.period}>
                  <td className="px-3 py-2.5 sm:px-4 sm:py-3 whitespace-nowrap font-medium text-gray-900">
                    {formatDateOrPeriod(row.period)}
                  </td>
                  <td className="px-3 py-2.5 sm:px-4 sm:py-3 whitespace-nowrap font-semibold text-gray-700 tabular-nums">
                    {formatDecimal(row.purchasedLitres)} L
                  </td>
                  <td className="px-3 py-2.5 sm:px-4 sm:py-3 whitespace-nowrap font-semibold text-gray-700 tabular-nums">
                    {formatDecimal(row.soldLitres)} L
                  </td>
                  <td className="px-3 py-2.5 sm:px-4 sm:py-3 whitespace-nowrap font-bold text-gray-900 tabular-nums">
                    {formatCurrency(row.grossProfit)}
                  </td>
                </tr>
              ))}
              {!rows.length ? (
                <tr>
                  <td className="px-4 py-8 text-center text-gray-500" colSpan={4}>
                    No activity matches your filters.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>

      {onPageChange ? (
        <PaginationBar
          isPending={isPending}
          itemLabel="periods"
          onPageChange={onPageChange}
          page={page}
          pageSize={pageSize}
          total={effectiveTotal}
        />
      ) : null}
    </Card>
  );
}
