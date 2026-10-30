import { DailyTrackerView } from "@/components/daily-tracker/daily-tracker-view";
import { listCustomerTracker } from "@/lib/customers";
import { requireSession } from "@/lib/require-session";
import { listSupplierTracker } from "@/lib/suppliers";

function businessDate() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const value = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value;
  return `${value("year")}-${value("month")}-${value("day")}`;
}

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
  const requestedDate =
    typeof params.date === "string" ? params.date : undefined;
  const date = isDate(requestedDate) ? requestedDate : businessDate();
  const tab = params.tab === "suppliers" ? "suppliers" : "customers";
  const rawShift = typeof params.shift === "string" ? params.shift.toUpperCase() : "ALL";
  const shift: "ALL" | "MORNING" | "EVENING" =
    rawShift === "MORNING" || rawShift === "EVENING" ? rawShift : "ALL";

  const [customerRows, supplierRows] = await Promise.all([
    listCustomerTracker(date, session.user.id),
    listSupplierTracker(date, session.user.id),
  ]);

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 py-6 sm:gap-6 sm:p-6 md:p-8">
      <DailyTrackerView
        customerRows={customerRows}
        date={date}
        initialShift={shift}
        initialTab={tab}
        key={date}
        supplierRows={supplierRows}
      />
    </main>
  );
}
