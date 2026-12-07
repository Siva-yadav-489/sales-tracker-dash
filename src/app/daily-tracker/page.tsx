import { DailyTrackerView } from "@/components/daily-tracker/daily-tracker-view";
import { indiaBusinessDate } from "@/lib/billing-utils";
import {
  getCustomerTrackerCounts,
  getMissedCustomerDeliveryDates,
  listCustomerTrackerPage,
} from "@/actions/customers/customers.model";
import type { TrackerSort } from "@/actions/customers/customers.types";
import {
  DEFAULT_PAGE_SIZE,
  parseDirectionParam,
  parsePageParam,
  parseShiftParam,
  parseSingleParam,
} from "@/lib/pagination";
import { requireSession } from "@/lib/require-session";
import {
  getMissedSupplierPurchaseDates,
  getSupplierTrackerCounts,
  listSupplierTrackerPage,
} from "@/actions/suppliers/suppliers.model";

function isDate(value: string | undefined): value is string {
  return Boolean(value && /^\d{4}-\d{2}-\d{2}$/.test(value));
}

function parseTrackerSort(value: string | undefined): TrackerSort {
  if (
    value === "quantity" ||
    value === "status" ||
    value === "timePreference"
  ) {
    return value;
  }
  return "name";
}

function parseCustomerTrackerStatus(
  value: string | undefined,
): string {
  if (!value) return "ALL";
  const parts = value
    .split(",")
    .map((s) => s.trim().toUpperCase())
    .filter(Boolean);
  const valid = parts.filter(
    (p) =>
      p === "UNMARKED" ||
      p === "MARKED" ||
      p === "DELIVERED" ||
      p === "SKIPPED",
  );
  return valid.length > 0 ? valid.join(",") : "ALL";
}

function parseSupplierTrackerStatus(
  value: string | undefined,
): string {
  if (!value) return "ALL";
  const parts = value
    .split(",")
    .map((s) => s.trim().toUpperCase())
    .filter(Boolean);
  const valid = parts.filter(
    (p) =>
      p === "UNMARKED" ||
      p === "MARKED" ||
      p === "PURCHASED" ||
      p === "SKIPPED",
  );
  return valid.length > 0 ? valid.join(",") : "ALL";
}

function parseTrackerMilkType(
  value: string | undefined,
): string {
  if (!value) return "ALL";
  const parts = value
    .split(",")
    .map((s) => s.trim().toUpperCase())
    .filter(Boolean);
  const valid = parts.filter((p) => p === "COW" || p === "BUFFALO");
  return valid.length > 0 ? valid.join(",") : "ALL";
}

export const dynamic = "force-dynamic";

export default async function DailyTrackerPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await requireSession();
  const params = await searchParams;
  const today = indiaBusinessDate();
  const requestedDate = parseSingleParam(params.date);
  const date = isDate(requestedDate) ? requestedDate : today;
  const tab = params.tab === "suppliers" ? "suppliers" : "customers";
  const shift = parseShiftParam(params.shift);
  const milkType = parseTrackerMilkType(parseSingleParam(params.milkType));
  const query = parseSingleParam(params.q)?.trim().slice(0, 100) ?? "";
  const sort = parseTrackerSort(parseSingleParam(params.sort));
  const direction = parseDirectionParam(params.direction, "asc");
  const page = parsePageParam(params.page);
  const rawStatus = parseSingleParam(params.status);

  if (tab === "suppliers") {
    const status = parseSupplierTrackerStatus(rawStatus);
    const [supplierPage, customerCounts, supplierCounts, missedSupplierDates] =
      await Promise.all([
        listSupplierTrackerPage(
          {
            date,
            page,
            pageSize: DEFAULT_PAGE_SIZE,
            query,
            shift,
            status,
            milkType,
            sort,
            direction,
          },
          session.user.id,
        ),
        getCustomerTrackerCounts(date, shift, session.user.id),
        getSupplierTrackerCounts(date, shift, session.user.id),
        getMissedSupplierPurchaseDates(session.user.id, today),
      ]);

    return (
      <main className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 py-6 sm:gap-6 sm:p-6 md:p-8">
        <DailyTrackerView
          customerCounts={customerCounts}
          customerRows={[]}
          date={date}
          direction={direction}
          filteredTotal={supplierPage.total}
          key={`${date}-${tab}`}
          milkType={milkType}
          missedDates={missedSupplierDates}
          page={supplierPage.page}
          pageSize={DEFAULT_PAGE_SIZE}
          query={query}
          shift={shift}
          sort={sort}
          status={status}
          supplierCounts={supplierCounts}
          supplierRows={supplierPage.rows}
          tab={tab}
          today={today}
        />
      </main>
    );
  }

  const status = parseCustomerTrackerStatus(rawStatus);
  const [customerPage, customerCounts, supplierCounts, missedCustomerDates] =
    await Promise.all([
      listCustomerTrackerPage(
        {
          date,
          page,
          pageSize: DEFAULT_PAGE_SIZE,
          query,
          shift,
          status,
          milkType,
          sort,
          direction,
        },
        session.user.id,
      ),
      getCustomerTrackerCounts(date, shift, session.user.id),
      getSupplierTrackerCounts(date, shift, session.user.id),
      getMissedCustomerDeliveryDates(session.user.id, today),
    ]);

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 py-6 sm:gap-6 sm:p-6 md:p-8">
      <DailyTrackerView
        customerCounts={customerCounts}
        customerRows={customerPage.rows}
        date={date}
        direction={direction}
        filteredTotal={customerPage.total}
        key={`${date}-${tab}`}
        milkType={milkType}
        missedDates={missedCustomerDates}
        page={customerPage.page}
        pageSize={DEFAULT_PAGE_SIZE}
        query={query}
        shift={shift}
        sort={sort}
        status={status}
        supplierCounts={supplierCounts}
        supplierRows={[]}
        tab={tab}
        today={today}
      />
    </main>
  );
}
