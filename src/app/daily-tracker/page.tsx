import { DailyTrackerView } from "@/components/daily-tracker/daily-tracker-view";
import { getMissedCustomerDeliveryDates, listCustomerTracker } from "@/lib/customers";
import { requireSession } from "@/lib/require-session";
import { getMissedSupplierPurchaseDates, listSupplierTracker } from "@/lib/suppliers";
import { indiaBusinessDate } from "@/lib/billing-utils";

function isDate(value: string | undefined): value is string {
  return Boolean(value && /^\d{4}-\d{2}-\d{2}$/.test(value));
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
  const requestedDate =
    typeof params.date === "string" ? params.date : undefined;
  const date = isDate(requestedDate) ? requestedDate : today;
  const tab = params.tab === "suppliers" ? "suppliers" : "customers";
  const rawShift = typeof params.shift === "string" ? params.shift.toUpperCase() : "ALL";
  const shift: "ALL" | "MORNING" | "EVENING" =
    rawShift === "MORNING" || rawShift === "EVENING" ? rawShift : "ALL";

  const [customerRows, supplierRows, missedCustomerDates, missedSupplierDates] = await Promise.all([
    listCustomerTracker(date, session.user.id),
    listSupplierTracker(date, session.user.id),
    getMissedCustomerDeliveryDates(session.user.id, today),
    getMissedSupplierPurchaseDates(session.user.id, today),
  ]);

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 py-6 sm:gap-6 sm:p-6 md:p-8">
      <DailyTrackerView
        customerRows={customerRows}
        date={date}
        initialShift={shift}
        initialTab={tab}
        key={date}
        missedCustomerDates={missedCustomerDates}
        missedSupplierDates={missedSupplierDates}
        supplierRows={supplierRows}
        today={today}
      />
    </main>
  );
}
