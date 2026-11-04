"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  type ColumnDef,
} from "@tanstack/react-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDate, formatDecimal } from "@/lib/format";

type SupplierRow = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  timePreference?: "MORNING" | "EVENING";
  status: "ACTIVE" | "INACTIVE";
  createdAt: Date;
  subscriptions?: { milkType: "COW" | "BUFFALO"; defaultQuantity: string }[];
};

const columns: ColumnDef<SupplierRow>[] = [
  {
    accessorKey: "name",
    header: "Suppliers",
    cell: ({ row }) => {
      const initials = row.original.name
        .split(" ")
        .map((w) => w[0])
        .join("")
        .slice(0, 2)
        .toUpperCase();

      return (
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-rose-100 text-rose-700 font-bold text-xs flex items-center justify-center shrink-0 border border-rose-200">
            {initials}
          </div>
          <div className="min-w-0">
            <span className="font-bold text-gray-900 text-sm group-hover:text-brand-primary transition-colors block truncate">
              {row.original.name}
            </span>
            <p className="text-[11px] text-gray-500 font-medium truncate">
              {row.original.subscriptions &&
              row.original.subscriptions.length > 0
                ? row.original.subscriptions
                    .map(
                      (s) =>
                        `${s.milkType === "BUFFALO" ? "Buffalo" : "Cow"}: ${formatDecimal(s.defaultQuantity)} L`,
                    )
                    .join(" • ")
                : "No subscription"}
            </p>
          </div>
        </div>
      );
    },
  },
  {
    accessorKey: "timePreference",
    header: "Time Preference",
    cell: ({ row }) => {
      const pref = row.original.timePreference ?? "MORNING";
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-gray-100 text-gray-700 border border-gray-200">
          <span>{pref === "MORNING" ? "Morning" : "Evening"}</span>
        </span>
      );
    },
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ getValue }) => {
      const status = getValue<"ACTIVE" | "INACTIVE">();
      return (
        <Badge
          className={
            status === "ACTIVE"
              ? "bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold"
              : "bg-gray-100 text-gray-600 border border-gray-200 font-semibold"
          }
        >
          {status}
        </Badge>
      );
    },
  },
  {
    accessorKey: "createdAt",
    header: "Added",
    cell: ({ getValue }) => {
      const date = getValue<Date>();
      return (
        <span className="text-xs text-gray-500 font-medium">
          {date ? formatDate(date.toISOString().split("T")[0]!) : "—"}
        </span>
      );
    },
  },
];

export function SupplierTable({
  rows,
  page,
  pageCount,
  sort,
  direction,
}: {
  rows: SupplierRow[];
  page: number;
  pageCount: number;
  sort: "name" | "status" | "createdAt";
  direction: "asc" | "desc";
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  // TanStack Table intentionally returns mutable table APIs for rendering.
  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data: rows,
    columns,
    getCoreRowModel: getCoreRowModel(),
    manualSorting: true,
  });

  function update(values: Record<string, string>) {
    const next = new URLSearchParams(searchParams.toString());
    Object.entries(values).forEach(([key, value]) => next.set(key, value));
    router.push(`/suppliers?${next.toString()}`);
  }

  function handleClearFilters() {
    router.push("/suppliers");
  }

  const query = searchParams.get("q") ?? "";
  const hasFilters = Boolean(
    query ||
    (searchParams.get("status") && searchParams.get("status") !== "ACTIVE") ||
    (searchParams.get("shift") && searchParams.get("shift") !== "all"),
  );

  return (
    <div className="grid gap-3">
      {/* Mobile Card View */}
      <div className="divide-y divide-gray-100 md:hidden">
        {rows.map((row) => {
          const initials = row.name
            .split(" ")
            .map((w) => w[0])
            .join("")
            .slice(0, 2)
            .toUpperCase();

          return (
            <Link
              className="block px-4 py-3.5 hover:bg-gray-50/60 transition-colors"
              href={`/suppliers/${row.id}`}
              key={row.id}
              prefetch={false}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="w-10 h-10 rounded-full bg-rose-100 text-rose-700 font-bold text-xs flex items-center justify-center shrink-0 border border-rose-200">
                    {initials}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-sm text-gray-900 truncate">
                      {row.name}
                    </p>
                    <p className="text-xs text-gray-500 font-medium truncate mt-0.5">
                      {row.subscriptions && row.subscriptions.length > 0
                        ? row.subscriptions
                            .map(
                              (s) =>
                                `${s.milkType === "BUFFALO" ? "Buffalo" : "Cow"}: ${formatDecimal(s.defaultQuantity)} L`,
                            )
                            .join(" • ")
                        : "No subscription"}
                    </p>
                  </div>
                </div>
                <div className="shrink-0">
                  <Badge
                    className={
                      row.status === "ACTIVE"
                        ? "bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold px-2.5 py-0.5"
                        : "bg-gray-100 text-gray-600 border border-gray-200 font-semibold px-2.5 py-0.5"
                    }
                  >
                    {row.status}
                  </Badge>
                </div>
              </div>
            </Link>
          );
        })}
        {!rows.length ? (
          <EmptySuppliersView
            hasFilters={hasFilters}
            onClearFilters={handleClearFilters}
            query={query}
          />
        ) : null}
      </div>

      {/* Desktop Table View */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50/80 text-xs font-bold uppercase tracking-wider text-gray-500 border-b border-gray-100">
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  const sortable =
                    header.column.id === "name" ||
                    header.column.id === "status";
                  const isActive = sort === header.column.id;
                  return (
                    <th className="px-5 py-3.5" key={header.id}>
                      {sortable ? (
                        <button
                          className="hover:text-gray-900 inline-flex items-center gap-1 cursor-pointer font-bold uppercase tracking-wider"
                          onClick={() =>
                            update({
                              sort: header.column.id,
                              direction:
                                isActive && direction === "asc"
                                  ? "desc"
                                  : "asc",
                              page: "1",
                            })
                          }
                          type="button"
                        >
                          {String(header.column.columnDef.header)}
                          {isActive ? (direction === "asc" ? " ↑" : " ↓") : ""}
                        </button>
                      ) : (
                        String(header.column.columnDef.header)
                      )}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-gray-100">
            {table.getRowModel().rows.map((row) => (
              <tr
                className="hover:bg-gray-50/80 transition-colors cursor-pointer group"
                key={row.id}
                onClick={() => router.push(`/suppliers/${row.original.id}`)}
              >
                {row.getVisibleCells().map((cell) => (
                  <td className="px-5 py-3.5" key={cell.id}>
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))}
            {!rows.length ? (
              <tr>
                <td
                  className="px-5 py-12 text-center text-gray-500"
                  colSpan={columns.length}
                >
                  <EmptySuppliersView
                    hasFilters={hasFilters}
                    onClearFilters={handleClearFilters}
                    query={query}
                  />
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      {/* Pagination Bar */}
      <div className="flex items-center justify-between gap-3 px-4 py-3 border-t border-gray-100">
        <p className="text-xs text-gray-500 font-medium">
          Page {page} of {pageCount || 1}
        </p>
        <div className="flex gap-2">
          <Button
            disabled={page <= 1}
            onClick={() => update({ page: String(page - 1) })}
            variant="outline"
            className="rounded-xl h-8 px-3 text-xs"
          >
            Previous
          </Button>
          <Button
            disabled={page >= pageCount}
            onClick={() => update({ page: String(page + 1) })}
            variant="outline"
            className="rounded-xl h-8 px-3 text-xs"
          >
            Next
          </Button>
        </div>
      </div>
    </div>
  );
}

function EmptySuppliersView({
  query,
  hasFilters,
  onClearFilters,
}: {
  query?: string;
  hasFilters: boolean;
  onClearFilters: () => void;
}) {
  if (query) {
    return (
      <div className="flex flex-col items-center justify-center p-8 text-center max-w-md mx-auto">
        <div className="size-12 rounded-2xl bg-amber-50 text-amber-700 flex items-center justify-center text-xl mb-3 border border-amber-200">
          🔍
        </div>
        <h3 className="font-bold text-gray-900 text-sm">
          No suppliers matching &ldquo;{query}&rdquo;
        </h3>
        <p className="text-xs text-gray-500 mt-1 leading-relaxed">
          Check for spelling typos, or try searching by 10-digit mobile number
          or collection address.
        </p>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          <Button
            className="rounded-xl border-gray-200 text-xs font-semibold"
            onClick={onClearFilters}
            type="button"
            variant="outline"
          >
            Clear Search
          </Button>
          <Link href={`/suppliers/new?name=${encodeURIComponent(query)}`}>
            <Button className="rounded-xl bg-brand-primary text-white text-xs font-semibold">
              + Add &ldquo;{query}&rdquo; as Supplier
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  if (hasFilters) {
    return (
      <div className="flex flex-col items-center justify-center p-8 text-center max-w-md mx-auto">
        <div className="size-12 rounded-2xl bg-gray-100 text-gray-600 flex items-center justify-center text-xl mb-3">
          ⚡
        </div>
        <h3 className="font-bold text-gray-900 text-sm">
          No suppliers match active filters
        </h3>
        <p className="text-xs text-gray-500 mt-1">
          Try switching your shift toggle or status filter to find the supplier.
        </p>
        <Button
          className="mt-4 rounded-xl border-gray-200 text-xs font-semibold"
          onClick={onClearFilters}
          type="button"
          variant="outline"
        >
          Reset All Filters
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center p-10 text-center max-w-md mx-auto">
      <div className="size-14 rounded-3xl bg-rose-50 text-rose-700 flex items-center justify-center text-2xl mb-3 border border-rose-100">
        🐄
      </div>
      <h3 className="font-bold text-gray-900 text-base">
        No suppliers in your directory yet
      </h3>
      <p className="text-xs text-gray-500 mt-1 leading-relaxed">
        Add your local dairy farmers and milk suppliers to start logging daily
        milk purchases, tracking collection costs, and generating supplier
        payment bills.
      </p>
      <Link className="mt-5" href="/suppliers/new">
        <Button className="rounded-xl bg-brand-primary text-white font-semibold text-xs shadow-xs px-5 py-2.5">
          + Add Your First Supplier
        </Button>
      </Link>
    </div>
  );
}
