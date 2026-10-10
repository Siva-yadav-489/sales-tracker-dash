import Link from "next/link";

import { CustomerTable } from "@/components/customers/customer-table";
import { SummaryChips } from "@/components/directory/summary-chips";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { SubmitArrow } from "@/components/ui/submit-arrow";
import { getCustomerDirectorySummary, listCustomers, type CustomerSort, type CustomerStatusFilter } from "@/lib/customers";
import { requireSession } from "@/lib/require-session";

const pageSize = 20;

function one(value: string | string[] | undefined) {
  return typeof value === "string" ? value : undefined;
}

export default async function CustomersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireSession();
  const params = await searchParams;
  const query = one(params.q)?.trim().slice(0, 100) ?? "";
  const rawStatus = one(params.status);
  const status: CustomerStatusFilter = rawStatus === "ALL" || rawStatus === "INACTIVE" ? rawStatus : "ACTIVE";
  const rawSort = one(params.sort);
  const sort: CustomerSort = rawSort === "status" || rawSort === "createdAt" ? rawSort : "name";
  const direction = one(params.direction) === "desc" ? "desc" : "asc";
  const rawPage = Number(one(params.page));
  const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;
  const [result, summary] = await Promise.all([
    listCustomers({ page, pageSize, query, status, sort, direction }),
    getCustomerDirectorySummary(),
  ]);
  const pageCount = Math.ceil(result.total / pageSize);

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-3 py-4 sm:gap-6 sm:p-4 md:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold sm:text-2xl">Customers</h1>
          <p className="text-xs text-zinc-600 sm:text-sm">Manage active customers and their delivery subscriptions.</p>
        </div>
        <Link href="/customers/new"><Button>Add customer</Button></Link>
      </div>
      <SummaryChips
        activeCount={summary.activeCount}
        buffaloCount={summary.buffaloCount}
        cowCount={summary.cowCount}
        partyLabel="customers"
        prices={summary.prices}
      />
      <Card className="p-3 sm:p-4">
        <form className="grid gap-2 sm:grid-cols-[1fr_10rem_auto] sm:items-center">
          <div className="flex gap-2">
            <Input className="min-w-0 flex-1" defaultValue={query} name="q" placeholder="Search name, phone, or email" />
            <SubmitArrow label="Search customers" />
          </div>
          <Select defaultValue={status} name="status">
            <option value="ALL">All statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
          </Select>
        </form>
      </Card>
      <Card className="p-0">
        <CustomerTable direction={direction} page={page} pageCount={pageCount} rows={result.rows} sort={sort} />
      </Card>
    </main>
  );
}
