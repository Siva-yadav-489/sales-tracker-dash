import { generateInvoicesAction } from "@/app/billing/actions";
import { GenerateInvoicesForm } from "@/components/billing/generate-invoices-form";
import { InvoiceTable } from "@/components/billing/invoice-table";
import { Card } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { SubmitArrow } from "@/components/ui/submit-arrow";
import { listInvoices } from "@/lib/billing";
import { indiaBusinessDate } from "@/lib/billing-utils";
import { formatMonthYear } from "@/lib/format";
import { requireSession } from "@/lib/require-session";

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

export default async function CustomerBillingPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireSession();
  const { year, month } = periodParams(await searchParams);
  const invoices = await listInvoices("customer", year, month);
  const generateAction = generateInvoicesAction.bind(null, "customer");

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-3 py-4 sm:gap-6 sm:p-4 md:p-8">
      <div>
        <h1 className="text-xl font-semibold sm:text-2xl">Customer billing</h1>
        <p className="text-xs text-zinc-600 sm:text-sm">
          Period: <span className="font-semibold text-zinc-900">{formatMonthYear({ year, month })}</span> · Invoices for money received from customers.
        </p>
      </div>
      <Card className="p-3 sm:p-4">
        <form className="flex flex-wrap items-end gap-2">
          <div className="grid min-w-[8rem] flex-1 gap-1">
            <label className="text-xs font-medium sm:text-sm" htmlFor="month">Month</label>
            <Select defaultValue={month} id="month" name="month">
              {Array.from({ length: 12 }, (_, index) => (
                <option key={index + 1} value={index + 1}>
                  {formatMonthYear({ year, month: index + 1 })} ({new Date(Date.UTC(2026, index, 1)).toLocaleString("en", { month: "long" })})
                </option>
              ))}
            </Select>
          </div>
          <div className="grid min-w-[6rem] flex-1 gap-1">
            <label className="text-xs font-medium sm:text-sm" htmlFor="year">Year</label>
            <input className="h-10 rounded-md border border-[#b9cce3] bg-[#fbfdff] px-3 text-sm" defaultValue={year} id="year" max="9999" min="2000" name="year" type="number" />
          </div>
          <SubmitArrow label="Show invoices" />
        </form>
        <div className="mt-4"><GenerateInvoicesForm action={generateAction} month={month} year={year} /></div>
      </Card>
      <Card className="p-0"><InvoiceTable kind="customer" rows={invoices} /></Card>
    </main>
  );
}
