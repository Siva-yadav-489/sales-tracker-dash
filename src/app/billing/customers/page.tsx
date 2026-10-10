import Link from "next/link";

import { generateInvoicesAction } from "@/app/billing/actions";
import { GenerateInvoicesForm } from "@/components/billing/generate-invoices-form";
import { InvoiceTable } from "@/components/billing/invoice-table";
import { Card } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { listInvoices } from "@/lib/billing";
import { indiaBusinessDate } from "@/lib/billing-utils";
import { requireSession } from "@/lib/require-session";

function currentPeriod() { const [year, month] = indiaBusinessDate().split("-").map(Number); return { year: year ?? 2026, month: month ?? 1 }; }
function periodParams(params: Record<string, string | string[] | undefined>) { const fallback = currentPeriod(); const year = typeof params.year === "string" ? Number(params.year) : fallback.year; const month = typeof params.month === "string" ? Number(params.month) : fallback.month; return { year: Number.isInteger(year) && year >= 2000 && year <= 9999 ? year : fallback.year, month: Number.isInteger(month) && month >= 1 && month <= 12 ? month : fallback.month }; }

export default async function CustomerBillingPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireSession(); const { year, month } = periodParams(await searchParams); const invoices = await listInvoices("customer", year, month); const generateAction = generateInvoicesAction.bind(null, "customer");
  return <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 md:p-8"><div className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-2xl font-semibold">Customer billing</h1><p className="text-sm text-zinc-600">Invoices for money received from customers.</p></div><Link className="text-sm font-medium underline" href="/billing/suppliers">Supplier billing</Link></div><Card className="p-4"><form className="flex flex-wrap items-end gap-3"><div className="grid gap-1"><label className="text-sm font-medium" htmlFor="month">Month</label><Select defaultValue={month} id="month" name="month">{Array.from({ length: 12 }, (_, index) => <option key={index + 1} value={index + 1}>{new Date(Date.UTC(2026, index, 1)).toLocaleString("en", { month: "long" })}</option>)}</Select></div><div className="grid gap-1"><label className="text-sm font-medium" htmlFor="year">Year</label><input className="h-9 rounded-md border border-[#b9cce3] bg-[#fbfdff] px-3 text-sm" defaultValue={year} id="year" max="9999" min="2000" name="year" type="number" /></div><button className="h-9 rounded-md bg-[#2f5d8a] px-3 text-sm font-medium text-white" type="submit">Show</button></form><div className="mt-4"><GenerateInvoicesForm action={generateAction} month={month} year={year} /></div></Card><Card className="p-0"><InvoiceTable kind="customer" rows={invoices} /></Card></main>;
}
