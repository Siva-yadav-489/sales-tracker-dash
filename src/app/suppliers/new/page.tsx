import Link from "next/link";
import { createSupplierAction } from "@/actions/suppliers/suppliers.service";
import { SupplierForm } from "@/components/suppliers/supplier-form";
import { Card } from "@/components/ui/card";
import { indiaBusinessDate } from "@/lib/billing-utils";
import { requireSession } from "@/lib/require-session";

export default async function NewSupplierPage() {
  await requireSession();
  const defaultStartDate = indiaBusinessDate();
  return <main className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-3 py-4 sm:gap-6 sm:p-4 md:p-8"><div><Link className="text-sm text-zinc-600 hover:underline" href="/suppliers">← Suppliers</Link><h1 className="mt-2 text-2xl font-semibold">Add supplier</h1><p className="text-sm text-zinc-600">Create the supplier and their first purchase subscription together.</p></div><Card className="p-5"><SupplierForm action={createSupplierAction} defaultStartDate={defaultStartDate} includeSubscription /></Card></main>;
}
