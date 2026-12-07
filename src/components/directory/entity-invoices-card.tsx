import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { formatCurrency, formatDate } from "@/lib/format";
import type { EntityInvoiceRow } from "@/actions/billing/billing.types";

function statusClass(status: EntityInvoiceRow["status"]) {
  if (status === "PAID") return "bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold";
  if (status === "CANCELLED") return "bg-gray-100 text-gray-600 border border-gray-200 font-semibold";
  if (status === "OVERDUE") return "bg-rose-50 text-rose-800 border border-rose-200 font-bold";
  return "bg-amber-50 text-amber-800 border border-amber-200 font-semibold";
}

function displayStatus(status: EntityInvoiceRow["status"]) {
  if (status === "ISSUED") return "UNPAID";
  return status;
}

interface EntityInvoicesCardProps {
  kind: "customer" | "supplier";
  entityId: string;
  entityName: string;
  invoices: EntityInvoiceRow[];
}

export function EntityInvoicesCard({
  kind,
  entityId,
  entityName,
  invoices,
}: EntityInvoicesCardProps) {
  const returnTo = `/${kind === "customer" ? "customers" : "suppliers"}/${entityId}`;
  const getInvoiceHref = (invoiceId: string) => {
    const base = `/billing/${kind === "customer" ? "customers" : "suppliers"}/${invoiceId}`;
    const params = new URLSearchParams({
      returnTo,
      returnLabel: entityName,
    });
    return `${base}?${params.toString()}`;
  };

  return (
    <Card className="overflow-hidden rounded-2xl border border-gray-200/80 bg-white shadow-xs">
      <div className="flex items-center justify-between border-b border-gray-100 bg-gray-50/50 px-5 sm:px-6 py-4">
        <div>
          <h2 className="text-sm font-bold text-gray-900">Invoices</h2>
          <p className="text-xs text-gray-500">Billing history and generated statements</p>
        </div>
        {invoices.length > 0 ? (
          <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-gray-100 text-gray-700">
            {invoices.length} {invoices.length === 1 ? "invoice" : "invoices"}
          </span>
        ) : null}
      </div>

      {/* Mobile List View */}
      <div className="divide-y divide-gray-100 md:hidden">
        {invoices.map((invoice) => (
          <Link
            key={invoice.id}
            href={getInvoiceHref(invoice.id)}
            className="block p-4 space-y-2 hover:bg-gray-50/60 transition-colors"
            prefetch={false}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-sm font-semibold text-gray-900">
                <span>{formatDate(invoice.billingPeriodStart)}</span>
                <span className="text-gray-400 text-xs">→</span>
                <span>{formatDate(invoice.billingPeriodEnd)}</span>
              </div>
              <span className="font-extrabold text-gray-900 text-sm tabular-nums">
                {formatCurrency(invoice.amount)}
              </span>
            </div>

            <div className="flex items-center justify-between text-xs text-gray-500">
              <div className="flex items-center gap-1.5">
                <span>
                  {invoice.billableDays} {invoice.billableDays === 1 ? "day" : "days"}
                </span>
                {invoice.status === "PAID" && invoice.paidAt ? (
                  <span>• Paid on {formatDate(invoice.paidAt)}</span>
                ) : null}
              </div>

              <div className="flex items-center gap-1.5">
                {invoice.status === "PAID" && invoice.paymentType ? (
                  <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-gray-100 text-gray-700 border border-gray-200">
                    {invoice.paymentType === "UPI" ? "UPI" : "Cash"}
                  </span>
                ) : null}
                <Badge className={statusClass(invoice.status)}>
                  {displayStatus(invoice.status)}
                </Badge>
              </div>
            </div>
          </Link>
        ))}

        {!invoices.length ? (
          <div className="py-8 text-center text-xs text-gray-500">
            <p className="font-semibold text-gray-700">No invoices generated yet</p>
            <p className="text-gray-400 mt-1">Invoices will appear here once generated from Billing.</p>
          </div>
        ) : null}
      </div>

      {/* Desktop Table View */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-gray-100 bg-gray-50/80 text-[11px] font-bold uppercase tracking-wider text-gray-500">
            <tr>
              <th className="px-6 py-3">Billing Period</th>
              <th className="px-6 py-3">Billable Days</th>
              <th className="px-6 py-3">Amount</th>
              <th className="px-6 py-3">Payment</th>
              <th className="px-6 py-3">Status</th>
              <th className="px-6 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {invoices.map((invoice) => (
              <tr
                key={invoice.id}
                className="transition-colors hover:bg-gray-50/60 group"
              >
                <td className="px-6 py-3.5 font-medium text-gray-900">
                  <Link
                    href={getInvoiceHref(invoice.id)}
                    className="hover:text-brand-primary transition-colors"
                    prefetch={false}
                  >
                    {formatDate(invoice.billingPeriodStart)} – {formatDate(invoice.billingPeriodEnd)}
                  </Link>
                </td>
                <td className="px-6 py-3.5 text-gray-700">
                  {invoice.billableDays} {invoice.billableDays === 1 ? "day" : "days"}
                </td>
                <td className="px-6 py-3.5 font-extrabold text-gray-900 tabular-nums">
                  {formatCurrency(invoice.amount)}
                </td>
                <td className="px-6 py-3.5 text-xs text-gray-600">
                  {invoice.status === "PAID" ? (
                    <div className="flex items-center gap-1.5">
                      <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-gray-100 text-gray-700 border border-gray-200">
                        {invoice.paymentType === "UPI" ? "UPI" : "Cash"}
                      </span>
                      {invoice.paidAt ? (
                        <span className="text-[11px] text-gray-500">
                          {formatDate(invoice.paidAt)}
                        </span>
                      ) : null}
                    </div>
                  ) : (
                    <span className="text-gray-400">—</span>
                  )}
                </td>
                <td className="px-6 py-3.5">
                  <Badge className={statusClass(invoice.status)}>
                    {displayStatus(invoice.status)}
                  </Badge>
                </td>
                <td className="px-6 py-3.5 text-right">
                  <Link
                    href={getInvoiceHref(invoice.id)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-brand-primary hover:text-brand-primary-hover hover:underline"
                    prefetch={false}
                  >
                    View Invoice
                    <span aria-hidden="true">→</span>
                  </Link>
                </td>
              </tr>
            ))}
            {!invoices.length ? (
              <tr>
                <td colSpan={6} className="px-6 py-8 text-center text-xs text-gray-500">
                  <p className="font-semibold text-gray-700">No invoices generated yet</p>
                  <p className="text-gray-400 mt-1">Invoices will appear here once generated from Billing.</p>
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
