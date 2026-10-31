import Link from "next/link";

import { InvoicePdfButton } from "@/components/billing/invoice-pdf-button";
import { InvoiceStatusControls } from "@/components/billing/invoice-status-controls";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { buildMonthDays, defaultDueDate } from "@/lib/billing-utils";
import { formatCurrency, formatDate, formatDecimal } from "@/lib/format";

function badgeClass(status: string) {
  return status === "PAID"
    ? "rounded-full bg-brand-primary-soft px-2.5 py-0.5 text-xs font-semibold text-brand-primary"
    : status === "CANCELLED"
      ? "rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-semibold text-gray-600"
      : status === "OVERDUE"
        ? "rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-700"
        : "rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700";
}

type InvoiceRecord = {
  id: string;
  billingPeriodStart: string;
  billingPeriodEnd: string;
  billableDays: number;
  amount: string;
  status: "DRAFT" | "ISSUED" | "PAID" | "OVERDUE" | "CANCELLED";
  paymentType?: "CASH" | "UPI" | null;
  paidAt: Date | null;
};

type InvoiceItem = {
  id: string;
  serviceDate: string;
  quantity: string;
  unitPrice: string;
  amount: string;
  status?: string;
  milkType?: string | null;
};

export function InvoiceView({
  kind,
  backHref,
  backLabel,
  partyName,
  partyPhone,
  partyAddress,
  milkType,
  brandName,
  invoice,
  items,
  activeStartDate,
  activeEndDate,
  extraLines = [],
}: {
  kind: "customer" | "supplier";
  backHref: string;
  backLabel: string;
  partyName: string;
  partyPhone: string;
  partyAddress: string;
  milkType?: string;
  brandName?: string;
  invoice: InvoiceRecord;
  items: InvoiceItem[];
  activeStartDate?: string;
  activeEndDate?: string;
  extraLines?: { label: string; value: string }[];
}) {
  const billingPeriod = `${formatDate(invoice.billingPeriodStart)} – ${formatDate(invoice.billingPeriodEnd)}`;
  const dueDate = defaultDueDate(invoice.billingPeriodEnd);
  const payment =
    invoice.status === "PAID"
      ? invoice.paidAt
        ? `Paid on ${formatDate(invoice.paidAt)}`
        : `Paid on ${formatDate(invoice.billingPeriodEnd)}`
      : "Unpaid";
  const priceLabel = kind === "customer" ? "Price / Litre" : "Cost / Litre";
  const paymentTypeLabel = invoice.paymentType === "UPI" ? "UPI" : "Cash";

  // Use the active date boundaries within the billing period (accounts for mid-month joining and leaving)
  const startDate = activeStartDate || invoice.billingPeriodStart;
  const endDate = activeEndDate || invoice.billingPeriodEnd;
  const monthDates = buildMonthDays(startDate, endDate);

  const itemsByDate = new Map<string, InvoiceItem[]>();
  for (const item of items) {
    const list = itemsByDate.get(item.serviceDate) || [];
    list.push(item);
    itemsByDate.set(item.serviceDate, list);
  }

  const fallbackPrice =
    items.find((it) => parseFloat(it.unitPrice) > 0)?.unitPrice ||
    (kind === "customer" ? "60" : "45");

  const displayItems: (InvoiceItem & { isSkipped: boolean })[] = [];
  for (const dateStr of monthDates) {
    const existingList = itemsByDate.get(dateStr);
    if (existingList && existingList.length > 0) {
      for (const it of existingList) {
        const isSkipped =
          it.status === "SKIPPED" ||
          it.status === "CANCELLED" ||
          parseFloat(it.quantity) === 0;
        displayItems.push({
          ...it,
          isSkipped,
          status:
            it.status ??
            (isSkipped
              ? "SKIPPED"
              : kind === "customer"
                ? "DELIVERED"
                : "PURCHASED"),
        });
      }
    } else {
      displayItems.push({
        id: `skipped-${dateStr}`,
        serviceDate: dateStr,
        quantity: "0",
        unitPrice: fallbackPrice,
        amount: "0",
        status: "SKIPPED",
        isSkipped: true,
      });
    }
  }

  const totalQuantity = displayItems.reduce(
    (sum, item) => sum + (item.isSkipped ? 0 : parseFloat(item.quantity) || 0),
    0,
  );

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-4 sm:gap-6 px-3 sm:px-6 py-4 sm:py-8">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-600 shadow-xs transition-colors hover:bg-gray-50 hover:text-gray-900"
              href={backHref}
              title={`Back to ${backLabel}`}
            >
              ←
            </Link>
            <div className="min-w-0">
              <div className="flex items-center gap-2.5">
                <h1 className="text-xl font-bold tracking-tight text-gray-900 sm:text-2xl">
                  Invoice for {partyName}
                </h1>
                <Badge className={badgeClass(invoice.status)}>
                  {invoice.status === "ISSUED" ? "UNPAID" : invoice.status}
                </Badge>
                {invoice.status === "PAID" && invoice.paymentType ? (
                  <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-bold text-gray-700 border border-gray-200">
                    {paymentTypeLabel}
                  </span>
                ) : null}
              </div>
              <p className="text-xs text-gray-500 sm:text-sm">
                {partyPhone}
                {partyAddress ? ` • ${partyAddress}` : ""}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <InvoicePdfButton
              data={{
                kind,
                partyName,
                partyPhone,
                partyAddress,
                brandName,
                status: invoice.status,
                billingPeriod,
                dueDate,
                payment,
                milkType: milkType || "Cow Milk",
                items: displayItems.map((item) => ({
                  serviceDate: formatDate(item.serviceDate),
                  quantity: `${formatDecimal(item.quantity)} L`,
                  unitPrice: formatCurrency(item.unitPrice),
                  amount: formatCurrency(item.amount),
                  isSkipped: item.isSkipped,
                  status: item.status,
                  milkType: item.milkType,
                })),
                billableDays: invoice.billableDays,
                total: formatCurrency(invoice.amount),
                extraLines: [
                  ...(invoice.status === "PAID"
                    ? [{ label: "Payment Type", value: paymentTypeLabel }]
                    : []),
                  ...extraLines,
                ],
              }}
            />
          </div>
        </div>
      </div>

      <Card className="rounded-2xl border border-gray-200/80 bg-white p-4 sm:p-6 shadow-xs">
        {/* Billing info: 2 columns on mobile (Billing Period spans full row), 3/4 columns on desktop */}
        <div className="grid grid-cols-2 gap-2.5 text-sm sm:grid-cols-3 lg:grid-cols-4 sm:gap-3.5">
          <div className="col-span-2 rounded-xl bg-gray-50/70 p-3 sm:col-span-1 sm:p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-400 sm:text-xs">
              Billing Period
            </p>
            <p className="mt-0.5 font-semibold text-gray-900 sm:mt-1">{billingPeriod}</p>
          </div>
          <div className="rounded-xl bg-gray-50/70 p-3 sm:p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-400 sm:text-xs">
              Due Date
            </p>
            <p className="mt-0.5 font-semibold text-gray-900 sm:mt-1">{dueDate}</p>
          </div>
          <div className="rounded-xl bg-gray-50/70 p-3 sm:p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-400 sm:text-xs">
              Payment Status
            </p>
            <p
              className={`mt-0.5 font-semibold sm:mt-1 ${
                invoice.status === "PAID" ? "text-emerald-700" : "text-amber-700"
              }`}
            >
              {payment}
            </p>
          </div>
          {invoice.status === "PAID" ? (
            <div className="rounded-xl bg-gray-50/70 p-3 sm:p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-400 sm:text-xs">
                Payment Type
              </p>
              <p className="mt-0.5 font-semibold text-gray-900 sm:mt-1">
                {paymentTypeLabel}
              </p>
            </div>
          ) : null}
          <div className="rounded-xl bg-gray-50/70 p-3 sm:p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-400 sm:text-xs">
              Milk Type
            </p>
            <p className="mt-0.5 font-semibold text-gray-900 sm:mt-1">
              {milkType || "Cow Milk"}
            </p>
          </div>
          <div className="rounded-xl bg-gray-50/70 p-3 sm:p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-400 sm:text-xs">
              Total Qty
            </p>
            <p className="mt-0.5 font-semibold text-gray-900 sm:mt-1">
              {formatDecimal(totalQuantity)} L
            </p>
          </div>
          <div className="rounded-xl bg-gray-50/70 p-3 sm:p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-400 sm:text-xs">
              Total Amount
            </p>
            <p className="mt-0.5 font-semibold text-brand-primary sm:mt-1">
              {formatCurrency(invoice.amount)}
            </p>
          </div>
          <div className="rounded-xl bg-gray-50/70 p-3 sm:p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-400 sm:text-xs">
              Billable Days
            </p>
            <p className="mt-0.5 font-semibold text-gray-900 sm:mt-1">
              {invoice.billableDays}
            </p>
          </div>
        </div>
        {extraLines.length ? (
          <div className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
            {extraLines.map((line) => (
              <div key={line.label}>
                <p className="text-xs text-gray-400">{line.label}</p>
                <p className="font-semibold text-gray-900">{line.value}</p>
              </div>
            ))}
          </div>
        ) : null}
        <div className="mt-4 border-t border-gray-100 pt-4 sm:mt-6 sm:pt-5">
          <InvoiceStatusControls
            initialPaymentType={invoice.paymentType}
            invoiceId={invoice.id}
            kind={kind}
            status={invoice.status}
          />
        </div>
      </Card>

      <Card className="overflow-hidden rounded-2xl border border-gray-200/80 bg-white shadow-xs">
        <div className="border-b border-gray-100 bg-gray-50/50 px-6 py-4">
          <h2 className="text-sm font-bold text-gray-900">
            {kind === "customer" ? "Daily Delivery Items" : "Daily Purchase Items"}
          </h2>
        </div>
        {/* Mobile View */}
        <div className="divide-y divide-gray-100 md:hidden">
          {displayItems.map((item) => {
            const statusLabel =
              item.status === "DELIVERED"
                ? "Delivered"
                : item.status === "PURCHASED"
                  ? "Purchased"
                  : item.status === "CANCELLED"
                    ? "Cancelled"
                    : "Skipped";

            const milkLabel = item.milkType ? (item.milkType === "BUFFALO" ? "Buffalo" : "Cow") : "";

            return (
              <div
                className="flex items-start justify-between gap-3 px-5 py-3.5 text-sm"
                key={item.id}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <p
                      className={`font-semibold ${
                        item.isSkipped ? "text-rose-600" : "text-gray-900"
                      }`}
                    >
                      {formatDate(item.serviceDate)}
                    </p>
                    <span
                      className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold ${
                        item.isSkipped
                          ? item.status === "CANCELLED"
                            ? "bg-amber-50 text-amber-700 border border-amber-200"
                            : "bg-rose-50 text-rose-700 border border-rose-200"
                          : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      }`}
                    >
                      {statusLabel}
                    </span>
                    {milkLabel && milkType?.includes("&") ? (
                      <span className="text-[11px] font-medium text-gray-500">
                        ({milkLabel})
                      </span>
                    ) : null}
                  </div>
                  {item.isSkipped ? (
                    <p className="text-xs font-semibold text-rose-600 mt-0.5">
                      0 L · —
                    </p>
                  ) : (
                    <p className="text-xs text-gray-500 mt-0.5">
                      {formatDecimal(item.quantity)} L ·{" "}
                      {formatCurrency(item.unitPrice)}/L
                    </p>
                  )}
                </div>
                <p
                  className={`shrink-0 font-bold ${
                    item.isSkipped ? "text-rose-600" : "text-gray-900"
                  }`}
                >
                  {item.isSkipped ? "₹0.00" : formatCurrency(item.amount)}
                </p>
              </div>
            );
          })}
          <div className="flex items-center justify-between bg-gray-50/80 px-5 py-3.5 text-sm font-bold text-gray-900">
            <span>Total · {invoice.billableDays} billable days</span>
            <span className="text-base text-brand-primary">
              {formatCurrency(invoice.amount)}
            </span>
          </div>
        </div>

        {/* Desktop View */}
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-gray-100 bg-gray-50/80 text-[11px] font-bold uppercase tracking-wider text-gray-500">
              <tr>
                <th className="px-6 py-3">Date</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3">Litres</th>
                <th className="px-6 py-3">{priceLabel}</th>
                <th className="px-6 py-3">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {displayItems.map((item) => {
                const statusLabel =
                  item.status === "DELIVERED"
                    ? "Delivered"
                    : item.status === "PURCHASED"
                      ? "Purchased"
                      : item.status === "CANCELLED"
                        ? "Cancelled"
                        : "Skipped";

                const milkLabel = item.milkType ? (item.milkType === "BUFFALO" ? "Buffalo" : "Cow") : "";

                return (
                  <tr
                    className="transition-colors hover:bg-gray-50/60"
                    key={item.id}
                  >
                    <td
                      className={`px-6 py-3.5 font-medium ${
                        item.isSkipped
                          ? "font-semibold text-rose-600"
                          : "text-gray-900"
                      }`}
                    >
                      {formatDate(item.serviceDate)}
                    </td>
                    <td className="px-6 py-3.5">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold ${
                            item.isSkipped
                              ? item.status === "CANCELLED"
                                ? "bg-amber-50 text-amber-700 border border-amber-200"
                                : "bg-rose-50 text-rose-700 border border-rose-200"
                              : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          }`}
                        >
                          {statusLabel}
                        </span>
                        {milkLabel && milkType?.includes("&") ? (
                          <span className="text-xs font-medium text-gray-500">
                            ({milkLabel})
                          </span>
                        ) : null}
                      </div>
                    </td>
                    <td
                      className={`px-6 py-3.5 ${
                        item.isSkipped ? "font-semibold text-rose-600" : "text-gray-700"
                      }`}
                    >
                      {item.isSkipped ? "0 L" : `${formatDecimal(item.quantity)} L`}
                    </td>
                    <td
                      className={`px-6 py-3.5 ${
                        item.isSkipped ? "font-semibold text-rose-600" : "text-gray-700"
                      }`}
                    >
                      {item.isSkipped ? "—" : formatCurrency(item.unitPrice)}
                    </td>
                    <td
                      className={`px-6 py-3.5 font-semibold ${
                        item.isSkipped ? "font-semibold text-rose-600" : "text-gray-900"
                      }`}
                    >
                      {item.isSkipped ? "₹0.00" : formatCurrency(item.amount)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot className="border-t border-gray-200 bg-gray-50/60">
              <tr>
                <td className="px-6 py-4 font-bold text-gray-900" colSpan={4}>
                  Total · {invoice.billableDays} billable days
                </td>
                <td className="px-6 py-4 text-base font-black text-brand-primary">
                  {formatCurrency(invoice.amount)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </Card>
    </main>
  );
}
