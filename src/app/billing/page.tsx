import { generateInvoicesAction } from "@/app/billing/actions";
import { BillingView } from "@/components/billing/billing-view";
import {
  checkAllInvoicesGenerated,
  checkMissingDailyRecords,
  listInvoices,
} from "@/lib/billing";
import { indiaBusinessDate } from "@/lib/billing-utils";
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

export default async function BillingPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await requireSession();
  const params = await searchParams;
  const tab = params.tab === "suppliers" ? "suppliers" : "customers";
  const { year, month } = periodParams(params);

  const [customerInvoices, supplierInvoices, missingRecords, allInvoicesGenerated] =
    await Promise.all([
      listInvoices("customer", year, month, session.user.id),
      listInvoices("supplier", year, month, session.user.id),
      checkMissingDailyRecords(year, month, session.user.id),
      checkAllInvoicesGenerated(year, month, session.user.id),
    ]);

  const generateAllAction = generateInvoicesAction.bind(null, "all");

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 py-6 sm:gap-6 sm:p-6 md:p-8">
      <BillingView
        allInvoicesGenerated={allInvoicesGenerated}
        customerInvoices={customerInvoices}
        generateAllAction={generateAllAction}
        initialTab={tab}
        missingRecords={missingRecords}
        month={month}
        supplierInvoices={supplierInvoices}
        year={year}
      />
    </main>
  );
}
