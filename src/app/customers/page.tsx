import Link from "next/link";

import { CustomerTable } from "@/components/customers/customer-table";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { listCustomers, type CustomerSort, type CustomerStatusFilter } from "@/lib/customers";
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
  const result = await listCustomers({ page, pageSize, query, status, sort, direction });
  const pageCount = Math.ceil(result.total / pageSize);

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 md:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Customers</h1>
          <p className="text-sm text-zinc-600">Manage active customers and their delivery subscriptions.</p>
        </div>
        <Link href="/customers/new"><Button>Add customer</Button></Link>
      </div>
      <Card className="p-4">
        <form className="grid gap-3 md:grid-cols-[1fr_10rem_auto]">
          <Input defaultValue={query} name="q" placeholder="Search name, phone, or email" />
          <Select defaultValue={status} name="status">
            <option value="ALL">All statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
          </Select>
          <Button type="submit">Filter</Button>
        </form>
      </Card>
      <Card className="p-0">
        <CustomerTable direction={direction} page={page} pageCount={pageCount} rows={result.rows} sort={sort} />
      </Card>
    </main>
  );
}
