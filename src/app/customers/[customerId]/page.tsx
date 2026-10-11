import Link from "next/link";
import { notFound } from "next/navigation";

import {
  addCustomerSubscriptionAction,
  setCustomerStatusAction,
  updateCustomerAction,
} from "@/app/customers/actions";
import { CustomerForm } from "@/components/customers/customer-form";
import { SubscriptionForm } from "@/components/customers/subscription-form";
import { EntityStatusButton } from "@/components/directory/entity-status-button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { getCustomer } from "@/lib/customers";
import { formatDate, formatDecimal } from "@/lib/format";
import { requireSession } from "@/lib/require-session";

export default async function CustomerDetailPage({
  params,
}: {
  params: Promise<{ customerId: string }>;
}) {
  await requireSession();
  const { customerId } = await params;
  const result = await getCustomer(customerId);
  if (!result) notFound();

  const { customer, subscriptions } = result;
  const updateAction = updateCustomerAction.bind(null, customer.id);
  const addSubscriptionAction = addCustomerSubscriptionAction.bind(null, customer.id);
  const nextStatus = customer.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
  const statusAction = setCustomerStatusAction.bind(null, customer.id, nextStatus);

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-3 py-4 sm:gap-6 sm:p-4 md:p-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link className="text-sm text-zinc-600 hover:underline" href="/customers">← Customers</Link>
          <div className="mt-2 flex items-center gap-2">
            <h1 className="text-2xl font-semibold">{customer.name}</h1>
            <Badge className={customer.status === "ACTIVE" ? "bg-emerald-100 text-emerald-800" : "bg-zinc-200 text-zinc-700"}>{customer.status}</Badge>
          </div>
        </div>
        <EntityStatusButton
          action={statusAction}
          entityName={customer.name}
          entityType="customer"
          nextStatus={nextStatus}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="mb-4 text-lg font-semibold">Customer details</h2>
          <CustomerForm
            action={updateAction}
            initialValues={{ name: customer.name, email: customer.email, phone: customer.phone, address: customer.address, milkType: customer.milkType }}
          />
        </Card>
        <Card className="p-5">
          <h2 className="mb-2 text-lg font-semibold">Add subscription</h2>
          <p className="mb-4 text-sm text-zinc-600">A new subscription closes the current open period on the preceding date.</p>
          <SubscriptionForm action={addSubscriptionAction} />
        </Card>
      </div>

      <Card className="overflow-hidden">
        <div className="border-b border-zinc-200 px-5 py-4">
          <h2 className="font-semibold">Subscription history</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[500px] text-left text-sm">
            <thead className="bg-zinc-50 text-zinc-600"><tr><th className="px-5 py-3">Start</th><th className="px-5 py-3">End</th><th className="px-5 py-3">Price/L</th><th className="px-5 py-3">Default litres</th></tr></thead>
            <tbody>
              {subscriptions.map((subscription) => (
                <tr className="border-t border-zinc-200" key={subscription.id}>
                  <td className="px-5 py-3">{formatDate(subscription.startDate)}</td>
                  <td className="px-5 py-3">{subscription.endDate ? formatDate(subscription.endDate) : "Current"}</td>
                  <td className="px-5 py-3">₹{formatDecimal(subscription.costPerLitre)}</td>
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
