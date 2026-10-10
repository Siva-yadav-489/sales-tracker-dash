import Link from "next/link";

import { CustomerDeliveryRow } from "@/components/daily-tracker/customer-delivery-row";
import { SupplierPurchaseRow } from "@/components/daily-tracker/supplier-purchase-row";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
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
  const value = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value;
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
  const requestedDate = typeof params.date === "string" ? params.date : undefined;
  const date = isDate(requestedDate) ? requestedDate : businessDate();
  const [rows, supplierRows] = await Promise.all([listCustomerTracker(date), listSupplierTracker(date)]);

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 md:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Daily tracker</h1>
          <p className="text-sm text-zinc-600">Record actual customer milk deliveries.</p>
        </div>
        <div className="flex gap-3 text-sm font-medium text-zinc-700"><Link className="hover:underline" href="/customers">Manage customers</Link><Link className="hover:underline" href="/suppliers">Manage suppliers</Link><Link className="hover:underline" href="/statistics">Statistics</Link></div>
      </div>
      <Card className="p-4">
        <form className="flex items-end gap-3">
          <div className="grid gap-1"><label className="text-sm font-medium" htmlFor="date">Business date</label><Input defaultValue={date} id="date" name="date" type="date" /></div>
          <button className="h-9 rounded-md bg-zinc-900 px-3 text-sm font-medium text-white" type="submit">Show</button>
        </form>
      </Card>
      <Card className="overflow-hidden">
        <div className="border-b border-zinc-200 px-4 py-3"><h2 className="font-semibold">Customer deliveries</h2></div>
        <div className="hidden bg-sky-50 px-4 py-3 text-sm font-medium text-zinc-600 md:grid md:grid-cols-[minmax(12rem,1fr)_minmax(8rem,10rem)_auto]">
          <span>Customer</span><span>Quantity (L)</span><span>Actions</span>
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
        {!rows.length ? <p className="px-4 py-10 text-center text-sm text-zinc-500">No active customers have a subscription for this date.</p> : null}
      </Card>
      <Card className="overflow-hidden">
        <div className="border-b border-zinc-200 px-4 py-3"><h2 className="font-semibold">Supplier purchases</h2></div>
        <div className="hidden bg-sky-50 px-4 py-3 text-sm font-medium text-zinc-600 md:grid md:grid-cols-[minmax(12rem,1fr)_minmax(8rem,10rem)_auto]"><span>Supplier</span><span>Quantity (L)</span><span>Actions</span></div>
        {supplierRows.map((row) => <SupplierPurchaseRow date={date} defaultQuantity={row.defaultQuantity} key={`${row.supplierId}-${row.milkType}`} milkType={row.milkType} purchaseQuantity={row.purchaseQuantity} purchaseStatus={row.purchaseStatus} supplierId={row.supplierId} supplierName={row.supplierName} />)}
        {!supplierRows.length ? <p className="px-4 py-10 text-center text-sm text-zinc-500">No active suppliers have a subscription for this date.</p> : null}
      </Card>
    </main>
  );
}
