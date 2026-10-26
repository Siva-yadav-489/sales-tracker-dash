import { CustomerDeliveryRow } from "@/components/daily-tracker/customer-delivery-row";
import { DatePickerBar } from "@/components/daily-tracker/date-picker-bar";
import { SupplierPurchaseRow } from "@/components/daily-tracker/supplier-purchase-row";
import { ShiftToggle } from "@/components/navigation/shift-toggle";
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
  const rawShift = typeof params.shift === "string" ? params.shift.toUpperCase() : "ALL";
  const shift: "ALL" | "MORNING" | "EVENING" =
    rawShift === "MORNING" || rawShift === "EVENING" ? rawShift : "ALL";

  const [rows, supplierRows] = await Promise.all([
    listCustomerTracker(date),
    listSupplierTracker(date),
  ]);

  const filteredCustomerRows =
    shift === "ALL"
      ? rows
      : rows.filter((row) => row.timePreference === shift);

  const filteredSupplierRows =
    shift === "ALL"
      ? supplierRows
      : supplierRows.filter((row) => row.timePreference === shift);

  const delivered = filteredCustomerRows.filter(
    (row) => row.deliveryStatus === "DELIVERED",
  ).length;
  const purchased = filteredSupplierRows.filter(
    (row) => row.purchaseStatus === "PURCHASED",
  ).length;

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 py-6 sm:gap-6 sm:p-6 md:p-8">
      {/* Page Header matching DudhHisaab Daily Delivery */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
            Daily Delivery
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 font-medium mt-0.5">
            {formatDate(date)} ·{" "}
            <span className="font-semibold text-emerald-700">
              {tab === "customers"
                ? `${delivered}/${filteredCustomerRows.length} delivered`
                : `${purchased}/${filteredSupplierRows.length} purchased`}
            </span>
          </p>
        </div>

        {/* Shift Filter Toggle (All / Morning / Evening) */}
        <ShiftToggle current={shift} showAll={true} />
      </div>

      {/* Segmented Control: Customers (Milk OUT) vs Suppliers (Milk IN) */}
      <SubTabs
        current={tab}
        items={[
          {
            id: "customers",
            label: `Customers (Milk OUT) · ${filteredCustomerRows.length}`,
            href: `/daily-tracker?date=${date}&tab=customers${shift !== "ALL" ? `&shift=${shift.toLowerCase()}` : ""}`,
          },
          {
            id: "suppliers",
            label: `Suppliers (Milk IN) · ${filteredSupplierRows.length}`,
            href: `/daily-tracker?date=${date}&tab=suppliers${shift !== "ALL" ? `&shift=${shift.toLowerCase()}` : ""}`,
          },
        ]}
      />

      {/* Date Picker Bar Card */}
      <Card className="p-4 sm:p-5">
        <DatePickerBar
          currentDate={date}
          currentShift={shift !== "ALL" ? shift.toLowerCase() : undefined}
          currentTab={tab}
        />
      </Card>

      {/* Entries List Card */}
      {tab === "customers" ? (
        <Card className="overflow-hidden">
          <div className="hidden bg-gray-50/80 px-4 sm:px-5 py-3 text-xs font-bold uppercase tracking-wider text-gray-500 md:grid md:grid-cols-[1fr_130px_280px] md:gap-4 md:items-center">
            <span>Customer</span>
            <span className="text-center">Quantity (L)</span>
            <span className="text-left">Actions</span>
          </div>
          {filteredCustomerRows.map((row) => (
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
          {!filteredCustomerRows.length ? (
            <div className="px-4 py-12 text-center text-sm text-gray-500">
              <p className="font-semibold text-gray-700">No customers scheduled for this date and shift</p>
              <p className="text-xs text-gray-400 mt-1">Make sure active customers have valid subscriptions and matching delivery time.</p>
            </div>
          ) : null}
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="hidden bg-gray-50/80 px-4 sm:px-5 py-3 text-xs font-bold uppercase tracking-wider text-gray-500 md:grid md:grid-cols-[1fr_130px_280px] md:gap-4 md:items-center">
            <span>Supplier</span>
            <span className="text-center">Quantity (L)</span>
            <span className="text-left">Actions</span>
          </div>
          {filteredSupplierRows.map((row) => (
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
          {!filteredSupplierRows.length ? (
            <div className="px-4 py-12 text-center text-sm text-gray-500">
              <p className="font-semibold text-gray-700">No suppliers scheduled for this date and shift</p>
              <p className="text-xs text-gray-400 mt-1">Make sure active suppliers have valid subscriptions and matching collection time.</p>
            </div>
          ) : null}
        </Card>
      )}
    </main>
  );
}
