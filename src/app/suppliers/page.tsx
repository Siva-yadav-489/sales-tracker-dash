import Link from "next/link";

import { SummaryChips } from "@/components/directory/summary-chips";
import { SupplierTable } from "@/components/suppliers/supplier-table";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { SubmitArrow } from "@/components/ui/submit-arrow";
import { requireSession } from "@/lib/require-session";
import { getSupplierDirectorySummary, listSuppliers, type SupplierSort, type SupplierStatusFilter } from "@/lib/suppliers";

const pageSize = 20;
const one = (value: string | string[] | undefined) => typeof value === "string" ? value : undefined;

export default async function SuppliersPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireSession();
  const params = await searchParams;
  const query = one(params.q)?.trim().slice(0, 100) ?? "";
  const rawStatus = one(params.status);
  const status: SupplierStatusFilter = rawStatus === "ALL" || rawStatus === "INACTIVE" ? rawStatus : "ACTIVE";
  const rawSort = one(params.sort);
  const sort: SupplierSort = rawSort === "status" || rawSort === "createdAt" ? rawSort : "name";
  const direction = one(params.direction) === "desc" ? "desc" : "asc";
  const rawPage = Number(one(params.page));
  const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;
  const [result, summary] = await Promise.all([
    listSuppliers({ page, pageSize, query, status, sort, direction }),
    getSupplierDirectorySummary(),
  ]);
  const pageCount = Math.ceil(result.total / pageSize);

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-3 py-4 sm:gap-6 sm:p-4 md:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold sm:text-2xl">Suppliers</h1>
          <p className="text-xs text-zinc-600 sm:text-sm">Manage active milk suppliers and their purchase subscriptions.</p>
        </div>
        <Link href="/suppliers/new"><Button>Add supplier</Button></Link>
      </div>
      <SummaryChips
        activeCount={summary.activeCount}
        buffaloCount={summary.buffaloCount}
        cowCount={summary.cowCount}
        partyLabel="suppliers"
        prices={summary.prices}
      />
      <Card className="p-3 sm:p-4">
        <form className="grid gap-2 sm:grid-cols-[1fr_10rem] sm:items-center">
          <div className="flex gap-2">
            <Input className="min-w-0 flex-1" defaultValue={query} name="q" placeholder="Search name, phone, or email" />
            <SubmitArrow label="Search suppliers" />
          </div>
          <select className="h-10 rounded-md border border-zinc-300 bg-white px-3 text-sm" defaultValue={status} name="status">
            <option value="ALL">All statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
          </select>
        </form>
      </Card>
      <Card className="p-0">
        <SupplierTable direction={direction} page={page} pageCount={pageCount} rows={result.rows} sort={sort} />
      </Card>
    </main>
  );
}
