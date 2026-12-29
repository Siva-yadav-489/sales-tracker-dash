import Link from "next/link";
import { notFound } from "next/navigation";

import { addSupplierSubscriptionAction } from "@/actions/suppliers/suppliers.service";
import { SupplierSubscriptionForm } from "@/components/suppliers/supplier-subscription-form";
import { Card } from "@/components/ui/card";
import { indiaBusinessDate } from "@/lib/billing-utils";
import { trimTrailingZeros } from "@/lib/customer-validation";
import { requireSession } from "@/lib/require-session";
import { getSupplier } from "@/actions/suppliers/suppliers.model";

export default async function UpdateSupplierSubscriptionPage({
  params,
}: {
  params: Promise<{ supplierId: string }>;
}) {
  const session = await requireSession();
  const { supplierId } = await params;
  const result = await getSupplier(supplierId, session.user.id);
  if (!result) notFound();

  const { supplier, subscriptions } = result;
  const today = indiaBusinessDate();
  const latestByMilkType = (milkType: "COW" | "BUFFALO") => {
    const match =
      subscriptions.find(
        (s) => s.milkType === milkType && (!s.endDate || s.endDate >= today),
      ) ?? subscriptions.find((s) => s.milkType === milkType);
    return match
      ? {
          costPerLitre: match.costPerLitre,
          defaultQuantity: trimTrailingZeros(match.defaultQuantity),
        }
      : undefined;
  };
  const activeSubscription =
    subscriptions.find((s) => !s.endDate || s.endDate >= today) ??
    subscriptions[0];
  const currentSubscriptions = {
    COW: latestByMilkType("COW"),
    BUFFALO: latestByMilkType("BUFFALO"),
  };
  const addSubscriptionAction = addSupplierSubscriptionAction.bind(null, supplier.id);

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-5 px-4 py-6 sm:px-6 md:py-8">
      <div>
        <Link
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-gray-900 transition-colors"
          href={`/suppliers/${supplier.id}`}
        >
          ← Back to {supplier.name}
        </Link>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-gray-900">
          Update Subscription
        </h1>
        <p className="text-xs text-gray-500 mt-0.5">
          A new subscription closes the current open period for this milk type on the preceding date.
        </p>
      </div>

      <Card className="rounded-2xl border border-gray-200/80 bg-white p-5 sm:p-6 shadow-xs">
        <SupplierSubscriptionForm
          action={addSubscriptionAction}
          currentSubscriptions={currentSubscriptions}
          defaultMilkType={activeSubscription?.milkType ?? "COW"}
          defaultStartDate={today}
          supplierId={supplier.id}
        />
      </Card>
    </main>
  );
}

