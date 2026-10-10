"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { flexRender, getCoreRowModel, useReactTable, type ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

type SupplierRow = { id: string; name: string; email: string | null; phone: string; address: string; status: "ACTIVE" | "INACTIVE"; createdAt: Date };
const columns: ColumnDef<SupplierRow>[] = [
  { accessorKey: "name", header: "Supplier", cell: ({ row }) => <Link className="font-medium text-zinc-900 underline-offset-4 hover:underline" href={`/suppliers/${row.original.id}`}>{row.original.name}</Link> },
  { accessorKey: "phone", header: "Phone" }, { accessorKey: "email", header: "Email", cell: ({ getValue }) => getValue<string | null>() ?? "—" },
  { accessorKey: "status", header: "Status", cell: ({ getValue }) => { const status = getValue<"ACTIVE" | "INACTIVE">(); return <Badge className={status === "ACTIVE" ? "bg-emerald-100 text-emerald-800" : "bg-zinc-200 text-zinc-700"}>{status}</Badge>; } },
];
export function SupplierTable({ rows, page, pageCount, sort, direction }: { rows: SupplierRow[]; page: number; pageCount: number; sort: "name" | "status" | "createdAt"; direction: "asc" | "desc" }) {
  const router = useRouter(); const searchParams = useSearchParams();
  // TanStack Table intentionally returns mutable table APIs for rendering.
  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({ data: rows, columns, getCoreRowModel: getCoreRowModel(), manualSorting: true });
  function update(values: Record<string, string>) { const next = new URLSearchParams(searchParams.toString()); Object.entries(values).forEach(([key, value]) => next.set(key, value)); router.push(`/suppliers?${next.toString()}`); }
  return <div className="grid gap-4"><div className="overflow-x-auto rounded-md border border-zinc-200"><table className="w-full min-w-[600px] text-left text-sm"><thead className="bg-zinc-50 text-zinc-600">{table.getHeaderGroups().map((group) => <tr key={group.id}>{group.headers.map((header) => { const sortable = header.column.id === "name" || header.column.id === "status"; const active = sort === header.column.id; return <th className="px-4 py-3 font-medium" key={header.id}>{sortable ? <button className="hover:text-zinc-950" onClick={() => update({ sort: header.column.id, direction: active && direction === "asc" ? "desc" : "asc", page: "1" })} type="button">{String(header.column.columnDef.header)}{active ? (direction === "asc" ? " ↑" : " ↓") : ""}</button> : String(header.column.columnDef.header)}</th>; })}</tr>)}</thead><tbody>{table.getRowModel().rows.map((row) => <tr className="border-t border-zinc-200" key={row.id}>{row.getVisibleCells().map((cell) => <td className="px-4 py-3" key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</td>)}</tr>)}{!rows.length ? <tr><td className="px-4 py-8 text-center text-zinc-500" colSpan={columns.length}>No suppliers found.</td></tr> : null}</tbody></table></div><div className="flex items-center justify-between"><p className="text-sm text-zinc-600">Page {page} of {pageCount || 1}</p><div className="flex gap-2"><Button disabled={page <= 1} onClick={() => update({ page: String(page - 1) })} variant="outline">Previous</Button><Button disabled={page >= pageCount} onClick={() => update({ page: String(page + 1) })} variant="outline">Next</Button></div></div></div>;
}
