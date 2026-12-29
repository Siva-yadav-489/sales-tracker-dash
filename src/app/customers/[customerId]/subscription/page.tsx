import Link from "next/link";
import { notFound } from "next/navigation";

import { addCustomerSubscriptionAction } from "@/actions/customers/customers.service";
import { SubscriptionForm } from "@/components/customers/subscription-form";
import { Card } from "@/components/ui/card";
import { getCustomer } from "@/actions/customers/customers.model";
import { indiaBusinessDate } from "@/lib/billing-utils";
import { trimTrailingZeros } from "@/lib/customer-validation";
import { requireSession } from "@/lib/require-session";

export default async function UpdateCustomerSubscriptionPage({
  params,
}: {
  params: Promise<{ customerId: string }>;
}) {
  const session = await requireSession();
  const { customerId } = await params;
  const result = await getCustomer(customerId, session.user.id);
  if (!result) notFound();

  const { customer, subscriptions } = result;
  const today = indiaBusinessDate();
  const currentSubscription =
    subscriptions.find((s) => !s.endDate || s.endDate >= today) ??
    subscriptions[0];
  const addSubscriptionAction = addCustomerSubscriptionAction.bind(null, customer.id);

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-5 px-4 py-6 sm:px-6 md:py-8">
      <div>
        <Link
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-gray-900 transition-colors"
          href={`/customers/${customer.id}`}
        >
          ← Back to {customer.name}
        </Link>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-gray-900">
          Update Subscription
        </h1>
        <p className="text-xs text-gray-500 mt-0.5">
          A new subscription closes the current open period on the preceding date.
        </p>
      </div>

      <Card className="rounded-2xl border border-gray-200/80 bg-white p-5 sm:p-6 shadow-xs">
        <SubscriptionForm
          action={addSubscriptionAction}
          customerId={customer.id}
          defaultStartDate={today}
          initialValues={
            currentSubscription
              ? {
                  costPerLitre: currentSubscription.costPerLitre,
                  defaultQuantity: trimTrailingZeros(
                    currentSubscription.defaultQuantity,
                  ),
                }
              : undefined
          }
        />
      </Card>
    </main>
  );
}

