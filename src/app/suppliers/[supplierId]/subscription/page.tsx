import Link from "next/link";
import { notFound } from "next/navigation";

import { addSupplierSubscriptionAction } from "@/actions/suppliers/suppliers.service";
import { SupplierSubscriptionForm } from "@/components/suppliers/supplier-subscription-form";
import { Card } from "@/components/ui/card";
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

  const { supplier } = result;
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
        <SupplierSubscriptionForm action={addSubscriptionAction} supplierId={supplier.id} />
      </Card>
    </main>
  );
}

