import Link from "next/link";
import { notFound } from "next/navigation";

import {
  getSupplierMonthlyActivityAction,
  setSupplierStatusAction,
} from "@/actions/suppliers/suppliers.service";
import { EntityInvoicesCard } from "@/components/directory/entity-invoices-card";
import { EntityStatusButton } from "@/components/directory/entity-status-button";
import { MonthlyActivityCalendar } from "@/components/directory/monthly-activity-calendar";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { getSupplierInvoices } from "@/actions/billing/billing.model";
import { formatCurrency, formatDate, formatDecimal } from "@/lib/format";
import { indiaBusinessDate } from "@/lib/billing-utils";
import { requireSession } from "@/lib/require-session";
import {
  getSupplier,
  getSupplierMonthlyActivity,
  getSupplierUnbilledSummary,
} from "@/actions/suppliers/suppliers.model";

export default async function SupplierDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ supplierId: string }>;
  searchParams?: Promise<{ created?: string }>;
}) {
  const session = await requireSession();
  const { supplierId } = await params;
  const qParams = (await searchParams) || {};
  const isNewlyCreated = qParams.created === "true";
  const today = indiaBusinessDate();
  const [currentY, currentM] = today.split("-").map(Number);

  const [result, unbilledSummary, invoices, monthlyActivity] =
    await Promise.all([
      getSupplier(supplierId, session.user.id),
      getSupplierUnbilledSummary(supplierId, undefined, session.user.id),
      getSupplierInvoices(supplierId, session.user.id),
      getSupplierMonthlyActivity(
        supplierId,
        currentY,
        currentM,
        session.user.id,
      ),
    ]);
  if (!result) notFound();

  const { supplier, subscriptions } = result;
  const nextStatus = supplier.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
  const statusAction = setSupplierStatusAction.bind(
    null,
    supplier.id,
    nextStatus,
  );

  const activeSubscriptions = subscriptions.filter(
    (s) => !s.endDate || s.endDate >= today,
  );
  const joinedOn =
    subscriptions.length > 0
      ? subscriptions.reduce(
          (minDate, s) => (s.startDate < minDate ? s.startDate : minDate),
          subscriptions[0].startDate,
        )
      : supplier.createdAt;

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 sm:px-6 md:py-8">
      {/* Header: Strictly single row with name and deactivate button */}
      <div className="flex items-center justify-between gap-3 min-w-0">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
          <Link
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-600 shadow-xs transition-colors hover:bg-gray-50 hover:text-gray-900"
            href="/suppliers"
            title="Back to Suppliers"
          >
            ←
          </Link>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-gray-900 truncate min-w-0">
            {supplier.name}
          </h1>
        </div>
        <div className="shrink-0">
          <EntityStatusButton
            action={statusAction}
            entityName={supplier.name}
            entityType="supplier"
            nextStatus={nextStatus}
            unbilledSummary={unbilledSummary}
          />
        </div>
      </div>

      {/* Newly Created Reassurance Success Banner */}
      {isNewlyCreated && (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-2xl border border-emerald-300 bg-emerald-50/90 p-4 text-emerald-950 shadow-xs animate-in fade-in">
          <div className="flex items-center gap-3">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-emerald-200 text-emerald-800 font-bold text-sm">
              ✓
            </span>
            <div>
              <p className="font-bold text-xs sm:text-sm">
                Supplier added successfully!
              </p>
              <p className="text-[11px] sm:text-xs text-emerald-800 mt-0.5">
                Daily milk collection schedule is active and will automatically
                appear in your tracker.
              </p>
            </div>
          </div>
          <Link href="/daily-tracker">
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-brand-primary px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-brand-primary-hover transition-colors">
              Go to Daily Tracker →
            </span>
          </Link>
        </div>
      )}

      <div className="grid gap-6">
        {/* Section 1: Supplier Details */}
        <Card className="rounded-2xl border border-gray-200/80 bg-white p-5 sm:p-6 shadow-xs">
          <div className="flex items-center justify-between pb-4 border-b border-gray-100">
            <div>
              <h2 className="text-base font-bold text-gray-900">
                Supplier Details
              </h2>
              <p className="text-xs text-gray-500">
                Contact information and collection shift
              </p>
            </div>
            <Link
              href={`/suppliers/${supplier.id}/edit`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl border border-gray-200 bg-white text-gray-700 shadow-xs hover:bg-gray-50 hover:text-gray-900 transition-colors cursor-pointer"
            >
              <svg
                className="size-3.5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"
                />
              </svg>
              Edit
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-y-4 gap-x-6 pt-4 text-sm">
            <div>
              <p className="text-xs font-medium text-gray-500">Supplier Name</p>
              <p className="font-semibold text-gray-900 mt-0.5 wrap-break-word">
                {supplier.name}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-gray-500">Phone</p>
              <p className="font-semibold text-gray-900 mt-0.5">
                {supplier.phone || "-"}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-gray-500">Email</p>
              <p className="font-semibold text-gray-900 mt-0.5 break-all">
                {supplier.email || "—"}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-gray-500">
                Collection Time
              </p>
              <p className="font-semibold text-gray-900 mt-0.5">
                {supplier.timePreference === "MORNING" ? "Morning" : "Evening"}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-gray-500">Status</p>
              <div className="mt-0.5">
                <Badge
                  className={
                    supplier.status === "ACTIVE"
                      ? "rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 px-2.5 py-0.5 text-xs font-semibold"
                      : "rounded-full bg-gray-100 text-gray-600 border border-gray-200 px-2.5 py-0.5 text-xs font-semibold"
                  }
                >
                  {supplier.status}
                </Badge>
              </div>
            </div>
            <div>
              <p className="text-xs font-medium text-gray-500">Joined On</p>
              <p className="font-semibold text-gray-900 mt-0.5">
                {formatDate(joinedOn)}
              </p>
            </div>
            <div className="col-span-2 sm:col-span-3">
              <p className="text-xs font-medium text-gray-500">Address</p>
              <p className="font-medium text-gray-900 mt-0.5 whitespace-pre-wrap">
                {supplier.address || "-"}
              </p>
            </div>
          </div>
        </Card>

        {/* Section 2: Current Subscription Details (Active suppliers only) */}
        {supplier.status === "ACTIVE" && (
          <Card className="rounded-2xl border border-gray-200/80 bg-white p-5 sm:p-6 shadow-xs">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100">
              <div>
                <h2 className="text-base font-bold text-gray-900">
                  Current Subscription
                </h2>
                <p className="text-xs text-gray-500">
                  Active purchase rates and daily expected collection
                </p>
              </div>
              <Link
                href={`/suppliers/${supplier.id}/subscription`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl bg-brand-primary text-white shadow-xs hover:bg-brand-primary-hover transition-colors cursor-pointer"
              >
                <svg
                  className="size-3.5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M12 4v16m8-8H4"
                  />
                </svg>
                Update
              </Link>
            </div>

            {activeSubscriptions.length > 0 ? (
              <div className="grid gap-3 pt-4 sm:grid-cols-2">
                {activeSubscriptions.map((sub) => (
                  <div
                    key={sub.id}
                    className="rounded-xl border border-gray-200 bg-gray-50/60 p-4 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-gray-900 text-sm">
                        {sub.milkType === "BUFFALO"
                          ? "Buffalo Milk"
                          : "Cow Milk"}
                      </span>
                      <span className="inline-flex items-center rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                        Active
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs pt-1">
                      <div>
                        <p className="text-gray-500">Default Daily</p>
                        <p className="font-bold text-gray-900 text-sm mt-0.5">
                          {formatDecimal(sub.defaultQuantity)} L
                        </p>
                      </div>
                      <div>
                        <p className="text-gray-500">Cost / Litre</p>
                        <p className="font-bold text-gray-900 text-sm mt-0.5">
                          {formatCurrency(sub.costPerLitre)}
                        </p>
                      </div>
                    </div>
                    <p className="text-[11px] text-gray-500 pt-1 border-t border-gray-200/60">
                      Effective since {formatDate(sub.startDate)}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-6 text-center text-sm text-gray-500">
                <p className="font-semibold text-gray-700">
                  No active subscriptions on record
                </p>
                <p className="text-xs text-gray-400 mt-1">
                  Click Update above to add a milk subscription.
                </p>
              </div>
            )}
          </Card>
        )}

        {/* Section 3: Monthly Purchases Calendar (Active suppliers only) */}
        {supplier.status === "ACTIVE" && (
          <MonthlyActivityCalendar
            entityName={supplier.name}
            entityType="supplier"
            initialData={monthlyActivity}
            onFetchMonth={getSupplierMonthlyActivityAction.bind(
              null,
              supplier.id,
            )}
            todayDate={today}
          />
        )}

        {/* Section 4: Subscription History */}
        <Card className="overflow-hidden rounded-2xl border border-gray-200/80 bg-white shadow-xs">
          <div className="border-b border-gray-100 bg-gray-50/50 px-5 sm:px-6 py-4">
            <h2 className="text-sm font-bold text-gray-900">
              Subscription History
            </h2>
          </div>
          {/* Mobile List View */}
          <div className="divide-y divide-gray-100 md:hidden">
            {subscriptions.map((subscription) => (
              <div className="p-4 space-y-2" key={subscription.id}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-gray-900 text-sm">
                      {subscription.milkType === "BUFFALO"
                        ? "Buffalo Milk"
                        : "Cow Milk"}
                    </span>
                    {subscription.endDate ? null : (
                      <span className="inline-flex items-center rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                        Current
                      </span>
                    )}
                  </div>
                  <span className="font-bold text-gray-900 text-sm">
                    {formatCurrency(subscription.costPerLitre)}/L
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs text-gray-500">
                  <span className="font-medium">
                    {formatDate(subscription.startDate)}
                    {" → "}
                    {subscription.endDate
                      ? formatDate(subscription.endDate)
                      : "Ongoing"}
                  </span>
                  <span className="font-semibold text-gray-800">
                    {formatDecimal(subscription.defaultQuantity)} L / day
                  </span>
                </div>
              </div>
            ))}
            {!subscriptions.length ? (
              <p className="px-4 py-8 text-center text-xs text-gray-500">
                No past subscriptions found.
              </p>
            ) : null}
          </div>

          {/* Desktop Table View */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-gray-100 bg-gray-50/80 text-[11px] font-bold uppercase tracking-wider text-gray-500">
                <tr>
                  <th className="px-6 py-3">Milk Type</th>
                  <th className="px-6 py-3">Start Date</th>
                  <th className="px-6 py-3">End Date</th>
                  <th className="px-6 py-3">Cost / Litre</th>
                  <th className="px-6 py-3">Default Litres</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {subscriptions.map((subscription) => (
                  <tr
                    className="transition-colors hover:bg-gray-50/60"
                    key={subscription.id}
                  >
                    <td className="px-6 py-3.5 font-semibold text-gray-900">
                      {subscription.milkType === "BUFFALO"
                        ? "Buffalo Milk"
                        : "Cow Milk"}
                    </td>
                    <td className="px-6 py-3.5 font-medium text-gray-900">
                      {formatDate(subscription.startDate)}
                    </td>
                    <td className="px-6 py-3.5 text-gray-600">
                      {subscription.endDate ? (
                        formatDate(subscription.endDate)
                      ) : (
                        <span className="inline-flex items-center rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-xs font-semibold text-emerald-800">
                          Current
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-3.5 font-semibold text-gray-900">
                      {formatCurrency(subscription.costPerLitre)}
                    </td>
                    <td className="px-6 py-3.5 text-gray-700">
                      {formatDecimal(subscription.defaultQuantity)} L
                    </td>
                  </tr>
                ))}
                {!subscriptions.length ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-6 py-8 text-center text-xs text-gray-500"
                    >
                      No past subscriptions found.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </Card>

        {/* Section 5: Invoices */}
        <EntityInvoicesCard
          entityId={supplier.id}
          entityName={supplier.name}
          invoices={invoices}
          kind="supplier"
        />
      </div>
    </main>
  );
}
