import Link from "next/link";

import { createCustomerAction } from "@/actions/customers/customers.service";
import { CustomerForm } from "@/components/customers/customer-form";
import { Card } from "@/components/ui/card";
import { indiaBusinessDate } from "@/lib/billing-utils";
import { requireSession } from "@/lib/require-session";

export default async function NewCustomerPage() {
  await requireSession();
  const defaultStartDate = indiaBusinessDate();
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-3 py-4 sm:gap-6 sm:p-4 md:p-8">
      <div>
        <Link className="text-sm text-zinc-600 hover:underline" href="/customers">← Customers</Link>
        <h1 className="mt-2 text-2xl font-semibold">Add customer</h1>
        <p className="text-sm text-zinc-600">Create the customer and their first delivery subscription together.</p>
      </div>
      <Card className="p-5">
        <CustomerForm
          action={createCustomerAction}
          defaultStartDate={defaultStartDate}
          includeSubscription
        />
      </Card>
    </main>
  );
}
