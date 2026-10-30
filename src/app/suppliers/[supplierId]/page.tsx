import Link from "next/link";
import { notFound } from "next/navigation";

import {
  addSupplierSubscriptionAction,
  setSupplierStatusAction,
  updateSupplierAction,
} from "@/app/suppliers/actions";
import { SupplierForm } from "@/components/suppliers/supplier-form";
import { SupplierSubscriptionForm } from "@/components/suppliers/supplier-subscription-form";
import { EntityStatusButton } from "@/components/directory/entity-status-button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { formatCurrency, formatDate, formatDecimal } from "@/lib/format";
import { requireSession } from "@/lib/require-session";
import { getSupplier, getSupplierUnbilledSummary } from "@/lib/suppliers";

export default async function SupplierDetailPage({
  params,
}: {
  params: Promise<{ supplierId: string }>;
}) {
  const session = await requireSession();
  const { supplierId } = await params;
  const [result, unbilledSummary] = await Promise.all([
    getSupplier(supplierId, session.user.id),
    getSupplierUnbilledSummary(supplierId, undefined, session.user.id),
  ]);
  if (!result) notFound();

  const { supplier, subscriptions } = result;
  const updateAction = updateSupplierAction.bind(null, supplier.id);
  const subscriptionAction = addSupplierSubscriptionAction.bind(null, supplier.id);
  const nextStatus = supplier.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
  const statusAction = setSupplierStatusAction.bind(null, supplier.id, nextStatus);

  const initials = supplier.name.slice(0, 2).toUpperCase();

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 sm:px-6 md:py-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-600 shadow-xs transition-colors hover:bg-gray-50 hover:text-gray-900"
            href="/suppliers"
            title="Back to Suppliers"
          >
            ←
          </Link>
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-100 font-bold text-amber-800">
            {initials}
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl font-bold tracking-tight text-gray-900 sm:text-2xl">{supplier.name}</h1>
              <Badge
                className={
                  supplier.status === "ACTIVE"
                    ? "rounded-full bg-brand-primary-soft px-2.5 py-0.5 text-xs font-semibold text-brand-primary"
                    : "rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-semibold text-gray-600"
                }
              >
                {supplier.status}
              </Badge>
            </div>
            <p className="text-xs text-gray-500">{supplier.phone} • {supplier.address}</p>
          </div>
        </div>
        <EntityStatusButton
          action={statusAction}
          entityName={supplier.name}
          entityType="supplier"
          nextStatus={nextStatus}
          unbilledSummary={unbilledSummary}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="rounded-2xl border border-gray-200/80 bg-white p-6 shadow-xs">
          <h2 className="mb-4 text-base font-bold text-gray-900">Supplier Details</h2>
          <SupplierForm
            action={updateAction}
            initialValues={{
              name: supplier.name,
              email: supplier.email,
              phone: supplier.phone,
              address: supplier.address,
              timePreference: supplier.timePreference,
            }}
          />
        </Card>
        <Card className="rounded-2xl border border-gray-200/80 bg-white p-6 shadow-xs">
          <h2 className="mb-1 text-base font-bold text-gray-900">Add Subscription</h2>
          <p className="mb-4 text-xs text-gray-500">
            A new subscription closes the current open period on the preceding date.
          </p>
          <SupplierSubscriptionForm action={subscriptionAction} />
        </Card>
      </div>

      <Card className="overflow-hidden rounded-2xl border border-gray-200/80 bg-white shadow-xs">
        <div className="border-b border-gray-100 bg-gray-50/50 px-6 py-4">
          <h2 className="text-sm font-bold text-gray-900">Subscription History</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[500px] text-left text-sm">
            <thead className="border-b border-gray-100 bg-gray-50/80 text-[11px] font-bold uppercase tracking-wider text-gray-500">
              <tr>
                <th className="px-6 py-3">Start</th>
                <th className="px-6 py-3">End</th>
                <th className="px-6 py-3">Cost / Litre</th>
                <th className="px-6 py-3">Default Litres</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {subscriptions.map((subscription) => (
                <tr className="transition-colors hover:bg-gray-50/60" key={subscription.id}>
                  <td className="px-6 py-3.5 font-medium text-gray-900">{formatDate(subscription.startDate)}</td>
                  <td className="px-6 py-3.5 text-gray-600">
                    {subscription.endDate ? formatDate(subscription.endDate) : (
                      <span className="inline-flex items-center rounded-md bg-brand-primary-soft px-2 py-0.5 text-xs font-semibold text-brand-primary">
                        Current
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-3.5 font-semibold text-gray-900">{formatCurrency(subscription.costPerLitre)}</td>
                  <td className="px-6 py-3.5 text-gray-700">{formatDecimal(subscription.defaultQuantity)} L</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </main>
  );
}
