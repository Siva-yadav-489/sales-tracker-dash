import Link from "next/link";
import { notFound } from "next/navigation";

import { updateSupplierAction } from "@/actions/suppliers/suppliers.service";
import { SupplierForm } from "@/components/suppliers/supplier-form";
import { Card } from "@/components/ui/card";
import { requireSession } from "@/lib/require-session";
import { getSupplier } from "@/actions/suppliers/suppliers.model";

export default async function EditSupplierPage({
  params,
}: {
  params: Promise<{ supplierId: string }>;
}) {
  const session = await requireSession();
  const { supplierId } = await params;
  const result = await getSupplier(supplierId, session.user.id);
  if (!result) notFound();

  const { supplier } = result;
  const updateAction = updateSupplierAction.bind(null, supplier.id);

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
          Edit Supplier Details
        </h1>
        <p className="text-xs text-gray-500 mt-0.5">
          Update personal information and collection shift.
        </p>
      </div>

      <Card className="rounded-2xl border border-gray-200/80 bg-white p-5 sm:p-6 shadow-xs">
        <SupplierForm
          action={updateAction}
          supplierId={supplier.id}
          initialValues={{
            name: supplier.name,
            email: supplier.email,
            phone: supplier.phone,
            address: supplier.address,
            timePreference: supplier.timePreference,
          }}
        />
      </Card>
    </main>
  );
}

