import { generateInvoicesAction } from "@/app/billing/actions";
import { GenerateInvoicesForm } from "@/components/billing/generate-invoices-form";
import { InvoiceTable } from "@/components/billing/invoice-table";
import { SubTabs } from "@/components/navigation/sub-tabs";
import { Card } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { SubmitArrow } from "@/components/ui/submit-arrow";
import { listInvoices } from "@/lib/billing";
import { indiaBusinessDate } from "@/lib/billing-utils";
import { requireSession } from "@/lib/require-session";

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function currentPeriod() {
  const [year, month] = indiaBusinessDate().split("-").map(Number);
  return { year: year ?? 2026, month: month ?? 1 };
}

function periodParams(params: Record<string, string | string[] | undefined>) {
  const fallback = currentPeriod();
  const year = typeof params.year === "string" ? Number(params.year) : fallback.year;
  const month = typeof params.month === "string" ? Number(params.month) : fallback.month;
  return {
    year: Number.isInteger(year) && year >= 2000 && year <= 9999 ? year : fallback.year,
    month: Number.isInteger(month) && month >= 1 && month <= 12 ? month : fallback.month,
  };
}

export default async function BillingPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireSession();
  const params = await searchParams;
  const tab = params.tab === "suppliers" ? "suppliers" : "customers";
  const { year, month } = periodParams(params);

  const kind = tab === "customers" ? "customer" : "supplier";
  const invoices = await listInvoices(kind, year, month);
  const generateAction = generateInvoicesAction.bind(null, kind);

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 py-6 sm:gap-6 sm:p-6 md:p-8">
      {/* Header matching DudhHisaab */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
            Billing &amp; Statements
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 font-medium mt-0.5">
            Billing Period: <span className="font-bold text-gray-900">{MONTH_NAMES[month - 1]} {year}</span> ·{" "}
            {tab === "customers"
              ? "Customer invoices & delivery receivables"
              : "Supplier invoices & purchase payables"}
          </p>
        </div>
      </div>

      <SubTabs
        current={tab}
        items={[
          {
            id: "customers",
            label: "Customer Invoices (Receivable)",
            href: `/billing?tab=customers&year=${year}&month=${month}`,
          },
          {
            id: "suppliers",
            label: "Supplier Invoices (Payable)",
            href: `/billing?tab=suppliers&year=${year}&month=${month}`,
          },
        ]}
      />

      <Card className="p-3.5 sm:p-5">
        <form className="grid grid-cols-[1fr_76px_auto] sm:flex sm:flex-wrap items-end gap-2 sm:gap-3">
          <input name="tab" type="hidden" value={tab} />
          <div className="grid gap-1 min-w-0">
            <label className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-gray-500 truncate" htmlFor="month">
              Month
            </label>
            <Select defaultValue={month} id="month" name="month" className="rounded-xl border-gray-200 text-sm">
              {MONTH_NAMES.map((name, index) => (
                <option key={index + 1} value={index + 1}>
                  {name}
                </option>
              ))}
            </Select>
          </div>
          <div className="grid gap-1 min-w-0">
            <label className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-gray-500 truncate" htmlFor="year">
              Year
            </label>
            <input
              className="h-10 w-full rounded-xl border border-gray-200 bg-white px-2.5 text-sm font-semibold text-gray-900"
              defaultValue={year}
              id="year"
              max="9999"
              min="2000"
              name="year"
              type="number"
            />
          </div>
          <div className="shrink-0">
            <SubmitArrow label="Show invoices" />
          </div>
        </form>
        <div className="mt-4 pt-4 border-t border-gray-100">
          <GenerateInvoicesForm action={generateAction} month={month} year={year} />
        </div>
      </Card>

      <Card className="p-0 overflow-hidden">
        <InvoiceTable
          currentMonth={month}
          currentTab={tab}
          currentYear={year}
          kind={kind}
          rows={invoices}
        />
      </Card>
    </main>
  );
}
