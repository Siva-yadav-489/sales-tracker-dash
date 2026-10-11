import Link from "next/link";

import { InvoicePdfButton } from "@/components/billing/invoice-pdf-button";
import { InvoiceStatusControls } from "@/components/billing/invoice-status-controls";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { formatCurrency, formatDate, formatDecimal } from "@/lib/format";

function badgeClass(status: string) {
  return status === "PAID" ? "bg-emerald-100 text-emerald-800" : status === "CANCELLED" ? "bg-zinc-200 text-zinc-700" : status === "OVERDUE" ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-800";
}

type InvoiceRecord = {
  id: string;
  billingPeriodStart: string;
  billingPeriodEnd: string;
  servicePeriodStart: string;
  servicePeriodEnd: string;
  billableDays: number;
  amount: string;
  isProrated: boolean;
  status: "DRAFT" | "ISSUED" | "PAID" | "OVERDUE" | "CANCELLED";
  paidAt: Date | null;
};

type InvoiceItem = { id: string; serviceDate: string; quantity: string; unitPrice: string; amount: string };

export function InvoiceView({
  kind,
  backHref,
  backLabel,
  partyName,
  partyPhone,
  partyAddress,
  invoice,
  items,
  extraLines = [],
}: {
  kind: "customer" | "supplier";
  backHref: string;
  backLabel: string;
  partyName: string;
  partyPhone: string;
  partyAddress: string;
  invoice: InvoiceRecord;
  items: InvoiceItem[];
  extraLines?: { label: string; value: string }[];
}) {
  const billingPeriod = `${formatDate(invoice.billingPeriodStart)} – ${formatDate(invoice.billingPeriodEnd)}`;
  const servicePeriod = `${formatDate(invoice.servicePeriodStart)} – ${formatDate(invoice.servicePeriodEnd)}${invoice.isProrated ? " (prorated)" : ""}`;
  const payment = invoice.paidAt ? `Paid ${formatDate(invoice.paidAt)}` : "Unpaid";
  const priceLabel = kind === "customer" ? "Price/L" : "Cost/L";

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-3 py-4 sm:gap-6 sm:p-4 md:p-8">
      <div>
        <Link className="text-sm text-zinc-600 hover:underline" href={backHref}>← {backLabel}</Link>
        <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-xl font-semibold break-words sm:text-2xl">Invoice for {partyName}</h1>
            <p className="text-xs text-zinc-600 break-words sm:text-sm">{partyPhone} · {partyAddress}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge className={badgeClass(invoice.status)}>{invoice.status}</Badge>
            <InvoicePdfButton
              data={{
                kind,
                partyName,
                partyPhone,
                partyAddress,
                status: invoice.status,
                billingPeriod,
                servicePeriod,
                payment,
                items: items.map((item) => ({
                  serviceDate: formatDate(item.serviceDate),
                  quantity: `${formatDecimal(item.quantity)} L`,
                  unitPrice: formatCurrency(item.unitPrice),
                  amount: formatCurrency(item.amount),
                })),
                billableDays: invoice.billableDays,
                total: formatCurrency(invoice.amount),
                extraLines,
              }}
            />
          </div>
        </div>
      </div>
      <Card className="p-4 sm:p-5">
        <div className="grid gap-4 text-sm sm:grid-cols-3">
          <div><p className="text-zinc-600">Billing period</p><p className="font-medium">{billingPeriod}</p></div>
          <div><p className="text-zinc-600">Service period</p><p className="font-medium">{servicePeriod}</p></div>
          <div><p className="text-zinc-600">Payment</p><p className="font-medium">{payment}</p></div>
        </div>
        {extraLines.length ? (
          <div className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
            {extraLines.map((line) => (
              <div key={line.label}><p className="text-zinc-600">{line.label}</p><p className="font-medium">{line.value}</p></div>
            ))}
          </div>
        ) : null}
        <div className="mt-5"><InvoiceStatusControls invoiceId={invoice.id} kind={kind} status={invoice.status} /></div>
      </Card>
      <Card className="overflow-hidden">
        <div className="border-b border-sky-100 bg-sky-50 px-4 py-3 sm:px-5 sm:py-4">
          <h2 className="font-semibold">{kind === "customer" ? "Daily delivery items" : "Daily purchase items"}</h2>
        </div>
        <div className="divide-y divide-[#d7e4f3] md:hidden">
          {items.map((item) => (
            <div className="flex items-start justify-between gap-3 px-4 py-3 text-sm" key={item.id}>
              <div>
                <p className="font-medium">{formatDate(item.serviceDate)}</p>
                <p className="text-zinc-600">{formatDecimal(item.quantity)} L · {formatCurrency(item.unitPrice)}/L</p>
              </div>
              <p className="shrink-0 font-medium">{formatCurrency(item.amount)}</p>
            </div>
          ))}
          <div className="flex items-center justify-between bg-sky-50 px-4 py-3 text-sm font-semibold">
            <span>Total · {invoice.billableDays} days</span>
            <span>{formatCurrency(invoice.amount)}</span>
          </div>
        </div>
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full text-left text-sm">
            <thead className="bg-sky-50 text-zinc-600">
              <tr>
                <th className="px-5 py-3">Date</th>
                <th className="px-5 py-3">Litres</th>
                <th className="px-5 py-3">{priceLabel}</th>
                <th className="px-5 py-3">Amount</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr className="border-t border-[#d7e4f3]" key={item.id}>
                  <td className="px-5 py-3">{formatDate(item.serviceDate)}</td>
                  <td className="px-5 py-3">{formatDecimal(item.quantity)} L</td>
                  <td className="px-5 py-3">{formatCurrency(item.unitPrice)}</td>
                  <td className="px-5 py-3">{formatCurrency(item.amount)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot className="border-t border-[#b9cce3] bg-sky-50">
              <tr>
                <td className="px-5 py-3 font-semibold" colSpan={3}>Total · {invoice.billableDays} billable days</td>
                <td className="px-5 py-3 font-semibold">{formatCurrency(invoice.amount)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </Card>
    </main>
  );
}
