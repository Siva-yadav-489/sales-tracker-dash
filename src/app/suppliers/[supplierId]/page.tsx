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
import { getSupplier } from "@/lib/suppliers";

export default async function SupplierDetailPage({
  params,
}: {
  params: Promise<{ supplierId: string }>;
}) {
  await requireSession();
  const { supplierId } = await params;
  const result = await getSupplier(supplierId);
  if (!result) notFound();

  const { supplier, subscriptions } = result;
  const updateAction = updateSupplierAction.bind(null, supplier.id);
  const subscriptionAction = addSupplierSubscriptionAction.bind(null, supplier.id);
  const nextStatus = supplier.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
  const statusAction = setSupplierStatusAction.bind(null, supplier.id, nextStatus);

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-3 py-4 sm:gap-6 sm:p-4 md:p-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link className="text-sm text-zinc-600 hover:underline" href="/suppliers">
            ← Suppliers
          </Link>
          <div className="mt-2 flex items-center gap-2">
            <h1 className="text-2xl font-semibold">{supplier.name}</h1>
            <Badge
              className={
                supplier.status === "ACTIVE"
                  ? "bg-emerald-100 text-emerald-800"
                  : "bg-zinc-200 text-zinc-700"
              }
            >
              {supplier.status}
            </Badge>
          </div>
        </div>
        <EntityStatusButton
          action={statusAction}
          entityName={supplier.name}
          entityType="supplier"
          nextStatus={nextStatus}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="mb-4 text-lg font-semibold">Supplier details</h2>
          <SupplierForm
            action={updateAction}
            initialValues={{
              name: supplier.name,
              email: supplier.email,
              phone: supplier.phone,
              address: supplier.address,
            }}
          />
        </Card>
        <Card className="p-5">
          <h2 className="mb-2 text-lg font-semibold">Add subscription</h2>
          <p className="mb-4 text-sm text-zinc-600">
            A new subscription closes the current open period on the preceding date.
          </p>
          <SupplierSubscriptionForm action={subscriptionAction} />
        </Card>
      </div>

      <Card className="overflow-hidden">
        <div className="border-b border-sky-100 bg-sky-50 px-5 py-4">
          <h2 className="font-semibold">Subscription history</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[500px] text-left text-sm">
            <thead className="bg-sky-50 text-zinc-600">
              <tr>
                <th className="px-5 py-3">Start</th>
                <th className="px-5 py-3">End</th>
                <th className="px-5 py-3">Cost/L</th>
                <th className="px-5 py-3">Default litres</th>
              </tr>
            </thead>
            <tbody>
              {subscriptions.map((subscription) => (
                <tr className="border-t border-[#d7e4f3]" key={subscription.id}>
                  <td className="px-5 py-3">{formatDate(subscription.startDate)}</td>
                  <td className="px-5 py-3">{subscription.endDate ? formatDate(subscription.endDate) : "Current"}</td>
                  <td className="px-5 py-3">{formatCurrency(subscription.costPerLitre)}</td>
                  <td className="px-5 py-3">{formatDecimal(subscription.defaultQuantity)} L</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </main>
  );
}
