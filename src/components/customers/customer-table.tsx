"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { flexRender, getCoreRowModel, useReactTable, type ColumnDef } from "@tanstack/react-table";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

type CustomerRow = { id: string; name: string; phone: string; address: string; status: "ACTIVE" | "INACTIVE"; createdAt: Date };

const columns: ColumnDef<CustomerRow>[] = [
  { accessorKey: "name", header: "Customer", cell: ({ row }) => <Link className="font-medium text-zinc-900 underline-offset-4 hover:underline" href={`/customers/${row.original.id}`}>{row.original.name}</Link> },
  { accessorKey: "phone", header: "Phone" },
  { accessorKey: "address", header: "Address", cell: ({ getValue }) => <span className="block max-w-56 truncate" title={getValue<string>()}>{getValue<string>()}</span> },
  { accessorKey: "status", header: "Status", cell: ({ getValue }) => { const status = getValue<"ACTIVE" | "INACTIVE">(); return <Badge className={status === "ACTIVE" ? "bg-emerald-100 text-emerald-800" : "bg-zinc-200 text-zinc-700"}>{status}</Badge>; } },
];

function statusBadge(status: "ACTIVE" | "INACTIVE") {
  return <Badge className={status === "ACTIVE" ? "bg-emerald-100 text-emerald-800" : "bg-zinc-200 text-zinc-700"}>{status}</Badge>;
}

export function CustomerTable({ rows, page, pageCount, sort, direction }: { rows: CustomerRow[]; page: number; pageCount: number; sort: "name" | "status" | "createdAt"; direction: "asc" | "desc" }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  // TanStack Table intentionally returns mutable table APIs for rendering.
  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({ data: rows, columns, getCoreRowModel: getCoreRowModel(), manualSorting: true });

  function update(values: Record<string, string>) {
    const next = new URLSearchParams(searchParams.toString());
    Object.entries(values).forEach(([key, value]) => next.set(key, value));
    router.push(`/customers?${next.toString()}`);
  }

  return (
    <div className="grid gap-4">
      <div className="divide-y divide-[#d7e4f3] md:hidden">
        {rows.map((row) => (
          <Link className="block px-3 py-3" href={`/customers/${row.id}`} key={row.id}>
            <div className="flex items-start justify-between gap-2">
              <p className="min-w-0 font-medium break-words">{row.name}</p>
              {statusBadge(row.status)}
            </div>
            <p className="mt-1 text-sm text-zinc-600">{row.phone}</p>
            <p className="text-sm text-zinc-500 break-words">{row.address}</p>
          </Link>
        ))}
        {!rows.length ? <p className="px-4 py-8 text-center text-sm text-zinc-500">No customers found.</p> : null}
      </div>
      <div className="hidden overflow-x-auto rounded-md border border-[#cbdcf0] md:block">
        <table className="w-full text-left text-sm">
          <thead className="bg-sky-50 text-zinc-600">
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  const sortable = header.column.id === "name" || header.column.id === "status";
                  const isActive = sort === header.column.id;
                  return (
                    <th className="px-4 py-3 font-medium" key={header.id}>
                      {sortable ? (
                        <button className="hover:text-zinc-950" onClick={() => update({ sort: header.column.id, direction: isActive && direction === "asc" ? "desc" : "asc", page: "1" })} type="button">
                          {String(header.column.columnDef.header)}{isActive ? (direction === "asc" ? " ↑" : " ↓") : ""}
                        </button>
                      ) : String(header.column.columnDef.header)}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.map((row) => (
              <tr className="border-t border-[#d7e4f3]" key={row.id}>
                {row.getVisibleCells().map((cell) => <td className="px-4 py-3" key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</td>)}
              </tr>
            ))}
            {!rows.length ? <tr><td className="px-4 py-8 text-center text-zinc-500" colSpan={columns.length}>No customers found.</td></tr> : null}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between gap-3 px-3 pb-3 md:px-0 md:pb-0">
        <p className="text-xs text-zinc-600 sm:text-sm">Page {page} of {pageCount || 1}</p>
        <div className="flex gap-2">
          <Button disabled={page <= 1} onClick={() => update({ page: String(page - 1) })} variant="outline">Previous</Button>
          <Button disabled={page >= pageCount} onClick={() => update({ page: String(page + 1) })} variant="outline">Next</Button>
        </div>
      </div>
    </div>
  );
}
