import Link from "next/link";
import { CustomerTable } from "@/components/customers/customer-table";
import { StatusFilterSelect } from "@/components/directory/status-filter-select";
import { ShiftToggle } from "@/components/navigation/shift-toggle";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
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
  const session = await requireSession();
  const params = await searchParams;
  const query = one(params.q)?.trim().slice(0, 100) ?? "";
  const rawStatus = one(params.status);
  const status: CustomerStatusFilter = rawStatus === "ALL" || rawStatus === "INACTIVE" ? rawStatus : "ACTIVE";
  const rawShift = one(params.shift)?.toUpperCase();
  const shift: "ALL" | "MORNING" | "EVENING" =
    rawShift === "MORNING" || rawShift === "EVENING" ? rawShift : "ALL";
  const rawSort = one(params.sort);
  const sort: CustomerSort = rawSort === "status" || rawSort === "createdAt" ? rawSort : "name";
  const direction = one(params.direction) === "desc" ? "desc" : "asc";
  const rawPage = Number(one(params.page));
  const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;

  const [result, summary] = await Promise.all([
    listCustomers({ page, pageSize, query, status, timePreference: shift, sort, direction }, session.user.id),
    getCustomerDirectorySummary(undefined, session.user.id),
  ]);
  const pageCount = Math.ceil(result.total / pageSize);

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 py-6 sm:gap-6 sm:p-6 md:p-8">
      {/* Header matching DudhHisaab Customers page */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
            Customers <span className="text-gray-400 font-semibold text-xl">({result.total})</span>
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 font-medium mt-0.5">
            Manage active customers, daily home deliveries and subscriptions.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <ShiftToggle current={shift} showAll={true} />
          <Link href="/customers/new">
            <Button className="bg-brand-primary hover:bg-brand-primary-hover text-white shadow-sm font-semibold rounded-xl gap-2">
              <span>+</span>
              <span>Add New</span>
            </Button>
          </Link>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <Card className="p-3 sm:p-4">
        <form className="grid gap-2 sm:grid-cols-[1fr_11rem] sm:items-center">
          {shift !== "ALL" ? <input name="shift" type="hidden" value={shift.toLowerCase()} /> : null}
          <div className="flex gap-2">
            <div className="relative flex-1">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </span>
              <Input
                className="pl-9 min-w-0 flex-1 rounded-xl border-gray-200 text-sm"
                defaultValue={query}
                name="q"
                placeholder="Search by name, phone, or address…"
              />
            </div>
            <SubmitArrow label="Search" />
          </div>
          <StatusFilterSelect defaultValue={status} />
        </form>
      </Card>

      {/* Summary strip */}
      <div className="grid grid-cols-3 divide-x divide-gray-100 rounded-xl bg-white border border-gray-200/80 py-2 px-1 text-center shadow-xs sm:flex sm:items-center sm:justify-between sm:px-4 sm:py-2.5 sm:divide-x-0">
        <div className="flex flex-col sm:flex-row items-center sm:gap-1.5 px-1 min-w-0">
          <span className="text-[10px] sm:text-xs font-medium sm:font-semibold text-gray-500 sm:text-gray-700 uppercase sm:normal-case tracking-wider sm:tracking-normal truncate max-w-full">
            Active Customers<span className="hidden sm:inline">:</span>
          </span>
          <span className="text-xs sm:text-xs font-bold text-gray-900 mt-0.5 sm:mt-0">
            {summary.activeCount}
          </span>
        </div>
        <div className="flex flex-col items-center px-1 min-w-0 sm:hidden">
          <span className="text-[10px] font-medium text-emerald-800 uppercase tracking-wider truncate max-w-full">
            Cow Milk
          </span>
          <span className="text-xs font-bold text-emerald-800 mt-0.5">
            {summary.cowCount}
          </span>
        </div>
        <div className="flex flex-col items-center px-1 min-w-0 sm:hidden">
          <span className="text-[10px] font-medium text-emerald-800 uppercase tracking-wider truncate max-w-full">
            Buffalo Milk
          </span>
          <span className="text-xs font-bold text-emerald-800 mt-0.5">
            {summary.buffaloCount}
          </span>
        </div>
        <div className="hidden sm:flex items-center gap-2 text-xs font-semibold text-emerald-800">
          <span>Cow Milk: {summary.cowCount}</span>
          <span>·</span>
          <span>Buffalo Milk: {summary.buffaloCount}</span>
        </div>
      </div>

      {/* Customer Table */}
      <Card className="p-0 overflow-hidden">
        <CustomerTable
          direction={direction}
          page={page}
          pageCount={pageCount}
          rows={result.rows}
          sort={sort}
        />
      </Card>
    </main>
  );
}
