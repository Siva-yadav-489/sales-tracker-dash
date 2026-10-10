import Link from "next/link";
import { SupplierTable } from "@/components/suppliers/supplier-table";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { listSuppliers, type SupplierSort, type SupplierStatusFilter } from "@/lib/suppliers";
import { requireSession } from "@/lib/require-session";

const pageSize = 20;
const one = (value: string | string[] | undefined) => typeof value === "string" ? value : undefined;
export default async function SuppliersPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireSession(); const params = await searchParams; const query = one(params.q)?.trim().slice(0, 100) ?? "";
  const rawStatus = one(params.status); const status: SupplierStatusFilter = rawStatus === "ALL" || rawStatus === "INACTIVE" ? rawStatus : "ACTIVE";
  const rawSort = one(params.sort); const sort: SupplierSort = rawSort === "status" || rawSort === "createdAt" ? rawSort : "name";
  const direction = one(params.direction) === "desc" ? "desc" : "asc"; const rawPage = Number(one(params.page)); const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;
  const result = await listSuppliers({ page, pageSize, query, status, sort, direction }); const pageCount = Math.ceil(result.total / pageSize);
  return <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 md:p-8"><div className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-2xl font-semibold">Suppliers</h1><p className="text-sm text-zinc-600">Manage active milk suppliers and their purchase subscriptions.</p></div><Link href="/suppliers/new"><Button>Add supplier</Button></Link></div><Card className="p-4"><form className="grid gap-3 md:grid-cols-[1fr_10rem_auto]"><Input defaultValue={query} name="q" placeholder="Search name, phone, or email" /><select className="h-9 rounded-md border border-zinc-300 bg-white px-3 text-sm" defaultValue={status} name="status"><option value="ALL">All statuses</option><option value="ACTIVE">Active</option><option value="INACTIVE">Inactive</option></select><Button type="submit">Filter</Button></form></Card><Card className="p-0"><SupplierTable direction={direction} page={page} pageCount={pageCount} rows={result.rows} sort={sort} /></Card></main>;
}
