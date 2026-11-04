"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, formatDate } from "@/lib/format";

type Invoice = {
  id: string;
  billingPeriodStart: string;
  billingPeriodEnd: string;
  billableDays: number;
  amount: string;
  status: "ISSUED" | "PAID" | "OVERDUE" | "CANCELLED";
  paymentType: "CASH" | "UPI" | null;
  paidAt: Date | null;
};

function statusClass(status: Invoice["status"]) {
  if (status === "PAID")
    return "bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold";
  if (status === "CANCELLED")
    return "bg-gray-100 text-gray-600 border border-gray-200 font-semibold";
  if (status === "OVERDUE")
    return "bg-rose-50 text-rose-800 border border-rose-200 font-bold";
  return "bg-amber-50 text-amber-800 border border-amber-200 font-semibold";
}

function displayStatus(status: Invoice["status"]) {
  if (status === "ISSUED") return "UNPAID";
  return status;
}

export function InvoiceTable({
  kind,
  rows,
  currentTab = "customers",
  currentYear,
  currentMonth,
  isLoading = false,
}: {
  kind: "customer" | "supplier";
  rows: { invoice: Invoice; partyName: string }[];
  currentTab?: string;
  currentYear?: number;
  currentMonth?: number;
  isLoading?: boolean;
}) {
  const router = useRouter();
  const title = kind === "customer" ? "Customer" : "Supplier";
  const href = (id: string) => {
    const query = new URLSearchParams();
    if (currentTab) query.set("returnTab", currentTab);
    if (currentYear) query.set("returnYear", String(currentYear));
    if (currentMonth) query.set("returnMonth", String(currentMonth));
    const qs = query.toString();
    return `/billing/${kind === "customer" ? "customers" : "suppliers"}/${id}${qs ? `?${qs}` : ""}`;
  };

  return (
    <div className="relative">
      {/* Mobile list view */}
      <div className="divide-y divide-gray-100 md:hidden">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center gap-3 px-4 py-16 text-center">
            <span className="size-6 animate-spin rounded-full border-2 border-brand-primary border-t-transparent" />
            <p className="text-sm font-semibold text-gray-700">
              Generating invoices…
            </p>
            <p className="text-xs text-gray-400">
              Locking daily records and creating statements
            </p>
          </div>
        ) : (
          rows.map(({ invoice, partyName }) => {
            const initials = partyName
              .split(" ")
              .map((w) => w[0])
              .join("")
              .slice(0, 2)
              .toUpperCase();

            return (
              <Link
                className="block px-3.5 py-3 hover:bg-gray-50/60 transition-colors"
                href={href(invoice.id)}
                key={invoice.id}
                prefetch={false}
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <div
                      className={`w-9 h-9 rounded-full ${kind === "customer" ? "bg-emerald-100 text-brand-primary" : "bg-rose-100 text-rose-700"} font-bold text-xs flex items-center justify-center shrink-0 border ${kind === "customer" ? "border-emerald-200" : "border-rose-200"}`}
                    >
                      {initials}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-gray-900 text-sm truncate">
                        {partyName}
                      </p>
                      <p className="text-[11px] text-gray-500 mt-0.5 truncate">
                        {invoice.status === "PAID"
                          ? `Paid on ${formatDate(invoice.paidAt ?? invoice.billingPeriodEnd)}`
                          : "Unpaid"}{" "}
                        • {invoice.billableDays}{" "}
                        {invoice.billableDays === 1 ? "day" : "days"}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end shrink-0 gap-1">
                    <Badge className={statusClass(invoice.status)}>
                      {displayStatus(invoice.status)}
                    </Badge>
                    <span className="text-sm font-extrabold text-gray-900 tabular-nums whitespace-nowrap">
                      {formatCurrency(invoice.amount)}
                    </span>
                    {invoice.status === "PAID" && invoice.paymentType ? (
                      <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-gray-100 text-gray-700 border border-gray-200">
                        {invoice.paymentType === "UPI" ? "UPI" : "Cash"}
                      </span>
                    ) : null}
                  </div>
                </div>
              </Link>
            );
          })
        )}
        {!isLoading && !rows.length ? (
          <p className="px-4 py-12 text-center text-sm text-gray-500">
            No invoices for this billing period.
          </p>
        ) : null}
      </div>

      {/* Desktop table view */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50/80 text-xs font-bold uppercase tracking-wider text-gray-500 border-b border-gray-100">
            <tr>
              <th className="px-5 py-3.5">{title}</th>
              <th className="px-5 py-3.5">Billable Days</th>
              <th className="px-5 py-3.5">Amount</th>
              <th className="px-5 py-3.5">Payment Type</th>
              <th className="px-5 py-3.5">Status</th>
              <th className="px-5 py-3.5">Paid on</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {isLoading ? (
              <tr>
                <td colSpan={6} className="px-5 py-16 text-center">
                  <div className="flex flex-col items-center justify-center gap-3">
                    <span className="size-6 animate-spin rounded-full border-2 border-brand-primary border-t-transparent" />
                    <p className="text-sm font-semibold text-gray-700">
                      Generating invoices…
                    </p>
                    <p className="text-xs text-gray-400">
                      Locking daily records and creating statements
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              rows.map(({ invoice, partyName }) => {
                const initials = partyName
                  .split(" ")
                  .map((w) => w[0])
                  .join("")
                  .slice(0, 2)
                  .toUpperCase();

                return (
                  <tr
                    className="hover:bg-gray-50/80 transition-colors cursor-pointer group"
                    key={invoice.id}
                    onClick={() => router.push(href(invoice.id))}
                  >
                    <td className="px-5 py-3.5 font-bold text-gray-900">
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`w-8 h-8 rounded-full ${kind === "customer" ? "bg-emerald-100 text-brand-primary" : "bg-rose-100 text-rose-700"} font-bold text-xs flex items-center justify-center shrink-0`}
                        >
                          {initials}
                        </div>
                        <span className="truncate group-hover:text-brand-primary transition-colors">
                          {partyName}
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-gray-700 text-xs font-semibold tabular-nums">
                      {invoice.billableDays}{" "}
                      {invoice.billableDays === 1 ? "day" : "days"}
                    </td>
                    <td className="px-5 py-3.5 font-bold text-gray-900 tabular-nums">
                      {formatCurrency(invoice.amount)}
                    </td>
                    <td className="px-5 py-3.5">
                      {invoice.status === "PAID" && invoice.paymentType ? (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-gray-100 text-gray-700 border border-gray-200">
                          {invoice.paymentType === "UPI" ? "UPI" : "Cash"}
                        </span>
                      ) : (
                        <span className="text-gray-400 text-xs">—</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge className={statusClass(invoice.status)}>
                        {displayStatus(invoice.status)}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-gray-600 font-medium">
                      {invoice.status === "PAID"
                        ? formatDate(invoice.paidAt ?? invoice.billingPeriodEnd)
                        : "—"}
                    </td>
                  </tr>
                );
              })
            )}
            {!isLoading && !rows.length ? (
              <tr>
                <td className="px-5 py-12 text-center" colSpan={6}>
                  <div className="flex flex-col items-center justify-center p-6 text-center max-w-md mx-auto">
                    <div className="size-12 rounded-2xl bg-gray-100 text-gray-500 flex items-center justify-center text-xl mb-3">
                      📄
                    </div>
                    <h3 className="font-bold text-gray-900 text-sm">
                      No {kind === "customer" ? "customer" : "supplier"}{" "}
                      invoices for this month
                    </h3>
                    <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                      Monthly statements are generated from recorded daily
                      deliveries once the month ends.
                    </p>
                    <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                      <Link
                        className="inline-flex items-center rounded-xl bg-brand-primary px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-brand-primary-hover transition-colors"
                        href="/daily-tracker"
                      >
                        Go to Daily Tracker
                      </Link>
                    </div>
                  </div>
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
