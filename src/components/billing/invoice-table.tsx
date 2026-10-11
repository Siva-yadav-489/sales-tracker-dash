import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { formatCurrency, formatDate } from "@/lib/format";

type Invoice = {
  id: string;
  billingPeriodStart: string;
  billingPeriodEnd: string;
  servicePeriodStart: string;
  servicePeriodEnd: string;
  amount: string;
  isProrated: boolean;
  status: "DRAFT" | "ISSUED" | "PAID" | "OVERDUE" | "CANCELLED";
  paidAt: Date | null;
};

function statusClass(status: Invoice["status"]) {
  if (status === "PAID") return "bg-emerald-100 text-emerald-800";
  if (status === "CANCELLED") return "bg-zinc-200 text-zinc-700";
  if (status === "OVERDUE") return "bg-red-100 text-red-800";
  return "bg-amber-100 text-amber-800";
}

export function InvoiceTable({ kind, rows }: { kind: "customer" | "supplier"; rows: { invoice: Invoice; partyName: string }[] }) {
  const title = kind === "customer" ? "Customer" : "Supplier";
  const href = (id: string) => `/billing/${kind === "customer" ? "customers" : "suppliers"}/${id}`;

  return (
    <div>
      <div className="divide-y divide-[#d7e4f3] md:hidden">
        {rows.map(({ invoice, partyName }) => (
          <Link className="block px-3 py-3" href={href(invoice.id)} key={invoice.id}>
            <div className="flex items-start justify-between gap-2">
              <p className="min-w-0 font-medium break-words">{partyName}</p>
              <Badge className={statusClass(invoice.status)}>{invoice.status}</Badge>
            </div>
            <p className="mt-1 text-sm text-zinc-600">{formatCurrency(invoice.amount)}</p>
            <p className="text-xs text-zinc-500">{formatDate(invoice.servicePeriodStart)} – {formatDate(invoice.servicePeriodEnd)}{invoice.isProrated ? " (prorated)" : ""}</p>
          </Link>
        ))}
        {!rows.length ? <p className="px-4 py-10 text-center text-sm text-zinc-500">No invoices for this billing period.</p> : null}
      </div>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-left text-sm">
          <thead className="bg-sky-50 text-zinc-600">
            <tr>
              <th className="px-4 py-3">{title}</th>
              <th className="px-4 py-3">Billing period</th>
              <th className="px-4 py-3">Service period</th>
              <th className="px-4 py-3">Amount</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Payment</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {rows.map(({ invoice, partyName }) => (
              <tr className="border-t border-[#d7e4f3]" key={invoice.id}>
                <td className="px-4 py-3 font-medium">{partyName}</td>
                <td className="px-4 py-3">{formatDate(invoice.billingPeriodStart)} – {formatDate(invoice.billingPeriodEnd)}</td>
                <td className="px-4 py-3">{formatDate(invoice.servicePeriodStart)} – {formatDate(invoice.servicePeriodEnd)}{invoice.isProrated ? " (prorated)" : ""}</td>
                <td className="px-4 py-3">{formatCurrency(invoice.amount)}</td>
                <td className="px-4 py-3"><Badge className={statusClass(invoice.status)}>{invoice.status}</Badge></td>
                <td className="px-4 py-3">{invoice.paidAt ? `Paid ${formatDate(invoice.paidAt)}` : "Unpaid"}</td>
                <td className="px-4 py-3"><Link className="font-medium underline underline-offset-4" href={href(invoice.id)}>View</Link></td>
              </tr>
            ))}
            {!rows.length ? <tr><td className="px-4 py-10 text-center text-zinc-500" colSpan={7}>No invoices for this billing period.</td></tr> : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
