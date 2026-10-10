import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/format";

type Invoice = { id: string; billingPeriodStart: string; billingPeriodEnd: string; servicePeriodStart: string; servicePeriodEnd: string; amount: string; isProrated: boolean; status: "DRAFT" | "ISSUED" | "PAID" | "OVERDUE" | "CANCELLED"; paidAt: Date | null };

function statusClass(status: Invoice["status"]) {
  if (status === "PAID") return "bg-emerald-100 text-emerald-800";
  if (status === "CANCELLED") return "bg-zinc-200 text-zinc-700";
  if (status === "OVERDUE") return "bg-red-100 text-red-800";
  return "bg-amber-100 text-amber-800";
}

export function InvoiceTable({ kind, rows }: { kind: "customer" | "supplier"; rows: { invoice: Invoice; partyName: string }[] }) {
  const title = kind === "customer" ? "Customer" : "Supplier";
  return <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead className="bg-sky-50 text-zinc-600"><tr><th className="px-4 py-3">{title}</th><th className="px-4 py-3">Billing period</th><th className="px-4 py-3">Service period</th><th className="px-4 py-3">Amount</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Payment</th><th className="px-4 py-3" /></tr></thead><tbody>{rows.map(({ invoice, partyName }) => <tr className="border-t border-[#d7e4f3]" key={invoice.id}><td className="px-4 py-3 font-medium">{partyName}</td><td className="px-4 py-3">{invoice.billingPeriodStart} – {invoice.billingPeriodEnd}</td><td className="px-4 py-3">{invoice.servicePeriodStart} – {invoice.servicePeriodEnd}{invoice.isProrated ? " (prorated)" : ""}</td><td className="px-4 py-3">{formatCurrency(invoice.amount)}</td><td className="px-4 py-3"><Badge className={statusClass(invoice.status)}>{invoice.status}</Badge></td><td className="px-4 py-3">{invoice.paidAt ? "Paid" : "Unpaid"}</td><td className="px-4 py-3"><Link className="font-medium underline underline-offset-4" href={`/billing/${kind === "customer" ? "customers" : "suppliers"}/${invoice.id}`}>View</Link></td></tr>)}{!rows.length ? <tr><td className="px-4 py-10 text-center text-zinc-500" colSpan={7}>No invoices for this billing period.</td></tr> : null}</tbody></table></div>;
}
