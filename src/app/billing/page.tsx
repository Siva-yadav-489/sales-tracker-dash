import { generateInvoicesAction } from "@/actions/billing/billing.service";
import { BillingView } from "@/components/billing/billing-view";
import {
  checkAllInvoicesGenerated,
  checkMissingDailyRecords,
  getInvoiceCounts,
  listInvoicesPage,
} from "@/actions/billing/billing.model";
import { indiaBusinessDate } from "@/lib/billing-utils";
import {
  DEFAULT_PAGE_SIZE,
  parseDirectionParam,
  parseInvoicePaymentTypeListParam,
  parseInvoiceSortParam,
  parseInvoiceStatusListParam,
  parsePageParam,
  parseSingleParam,
} from "@/lib/pagination";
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
  const query = parseSingleParam(params.q)?.trim().slice(0, 100) ?? "";
  const statuses = parseInvoiceStatusListParam(params.status);
  const paymentTypes = parseInvoicePaymentTypeListParam(params.paymentType);
  const sort = parseInvoiceSortParam(params.sort, "partyName");
  const direction = parseDirectionParam(params.direction, "asc");
  const page = parsePageParam(params.page);

  const kind = tab === "suppliers" ? "supplier" : "customer";

  // Fetch only what is needed:
  // 1. Lightweight counts for both tabs (customerCount, supplierCount)
  // 2. ONLY the active tab's current 25-record page with search/status/paymentType/sort
  // 3. Status checks for missing tracker entries & invoice generation
  const [tabCounts, pageData, missingRecords, allInvoicesGenerated] =
    await Promise.all([
      getInvoiceCounts(year, month, session.user.id),
      listInvoicesPage(
        {
          kind,
          year,
          month,
          page,
          pageSize: DEFAULT_PAGE_SIZE,
          query,
          status: statuses,
          paymentType: paymentTypes,
          sort,
          direction,
        },
        session.user.id,
      ),
      checkMissingDailyRecords(year, month, session.user.id),
      checkAllInvoicesGenerated(year, month, session.user.id),
    ]);

  const generateAllAction = generateInvoicesAction.bind(null, "all");

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 py-6 sm:gap-6 sm:p-6 md:p-8">
      <BillingView
        allInvoicesGenerated={allInvoicesGenerated}
        customerCount={tabCounts.customerCount}
        direction={direction}
        filteredTotal={pageData.filteredTotal}
        generateAllAction={generateAllAction}
        missingRecords={missingRecords}
        month={month}
        page={pageData.page}
        pageSize={pageData.pageSize}
        paymentTypes={paymentTypes}
        query={query}
        rows={pageData.rows}
        sort={sort}
        statuses={statuses}
        supplierCount={tabCounts.supplierCount}
        tab={tab}
        year={year}
      />
    </main>
  );
}
