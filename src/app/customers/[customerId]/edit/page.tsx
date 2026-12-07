import Link from "next/link";
import { notFound } from "next/navigation";

import { updateCustomerAction } from "@/actions/customers/customers.service";
import { CustomerForm } from "@/components/customers/customer-form";
import { Card } from "@/components/ui/card";
import { getCustomer } from "@/actions/customers/customers.model";
import { requireSession } from "@/lib/require-session";

export default async function EditCustomerPage({
  params,
}: {
  params: Promise<{ customerId: string }>;
}) {
  const session = await requireSession();
  const { customerId } = await params;
  const result = await getCustomer(customerId, session.user.id);
  if (!result) notFound();

  const { customer } = result;
  const updateAction = updateCustomerAction.bind(null, customer.id);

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
          Edit Customer Details
        </h1>
        <p className="text-xs text-gray-500 mt-0.5">
          Update personal information, milk preference, and delivery shift.
        </p>
      </div>

      <Card className="rounded-2xl border border-gray-200/80 bg-white p-5 sm:p-6 shadow-xs">
        <CustomerForm
          action={updateAction}
          customerId={customer.id}
          initialValues={{
            name: customer.name,
            email: customer.email,
            phone: customer.phone,
            address: customer.address,
            milkType: customer.milkType,
            timePreference: customer.timePreference,
          }}
        />
      </Card>
    </main>
  );
}

