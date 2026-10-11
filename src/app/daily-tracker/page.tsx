import { CustomerDeliveryRow } from "@/components/daily-tracker/customer-delivery-row";
import { DatePickerBar } from "@/components/daily-tracker/date-picker-bar";
import { SupplierPurchaseRow } from "@/components/daily-tracker/supplier-purchase-row";
import { SubTabs } from "@/components/navigation/sub-tabs";
import { Card } from "@/components/ui/card";
import { listCustomerTracker } from "@/lib/customers";
import { formatDate } from "@/lib/format";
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

export default async function DailyTrackerPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireSession();
  const params = await searchParams;
  const requestedDate =
    typeof params.date === "string" ? params.date : undefined;
  const date = isDate(requestedDate) ? requestedDate : businessDate();
  const tab = params.tab === "suppliers" ? "suppliers" : "customers";
  const [rows, supplierRows] = await Promise.all([
    listCustomerTracker(date),
    listSupplierTracker(date),
  ]);
  const delivered = rows.filter(
    (row) => row.deliveryStatus === "DELIVERED",
  ).length;
  const purchased = supplierRows.filter(
    (row) => row.purchaseStatus === "PURCHASED",
  ).length;

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-3 py-4 sm:gap-6 sm:p-4 md:p-8">
      <SubTabs
        current={tab}
        items={[
          {
            id: "customers",
            label: "Customers",
            href: `/daily-tracker?date=${date}&tab=customers`,
          },
          {
            id: "suppliers",
            label: "Suppliers",
            href: `/daily-tracker?date=${date}&tab=suppliers`,
          },
        ]}
      />
      <div>
        <h1 className="text-xl font-semibold sm:text-2xl">Daily Tracker</h1>
        <p className="text-xs text-zinc-600 sm:text-sm">
          {formatDate(date)} ·{" "}
          {tab === "customers"
            ? `${delivered}/${rows.length} delivered`
            : `${purchased}/${supplierRows.length} purchased`}
        </p>
      </div>
      <Card className="p-3 sm:p-4">
        <DatePickerBar currentDate={date} currentTab={tab} />
      </Card>

      {tab === "customers" ? (
        <Card className="overflow-hidden">
          <div className="hidden bg-sky-50 px-3 py-3 text-sm font-medium text-zinc-600 md:grid md:grid-cols-[minmax(8rem,1fr)_minmax(6rem,8rem)_auto] md:px-4">
            <span>Customer</span>
            <span>Quantity (L)</span>
            <span>Actions</span>
          </div>
          {rows.map((row) => (
            <CustomerDeliveryRow
              customerId={row.customerId}
              customerName={row.customerName}
              date={date}
              defaultQuantity={row.defaultQuantity}
              deliveryQuantity={row.deliveryQuantity}
              deliveryStatus={row.deliveryStatus}
              key={row.customerId}
            />
          ))}
          {!rows.length ? (
            <p className="px-4 py-10 text-center text-sm text-zinc-500">
              No active customers have a subscription for this date.
            </p>
          ) : null}
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="hidden bg-sky-50 px-3 py-3 text-sm font-medium text-zinc-600 md:grid md:grid-cols-[minmax(8rem,1fr)_minmax(6rem,8rem)_auto] md:px-4">
            <span>Supplier</span>
            <span>Quantity (L)</span>
            <span>Actions</span>
          </div>
          {supplierRows.map((row) => (
            <SupplierPurchaseRow
              date={date}
              defaultQuantity={row.defaultQuantity}
              key={`${row.supplierId}-${row.milkType}`}
              milkType={row.milkType}
              purchaseQuantity={row.purchaseQuantity}
              purchaseStatus={row.purchaseStatus}
              supplierId={row.supplierId}
              supplierName={row.supplierName}
            />
          ))}
          {!supplierRows.length ? (
            <p className="px-4 py-10 text-center text-sm text-zinc-500">
              No active suppliers have a subscription for this date.
            </p>
          ) : null}
        </Card>
      )}
    </main>
  );
}
