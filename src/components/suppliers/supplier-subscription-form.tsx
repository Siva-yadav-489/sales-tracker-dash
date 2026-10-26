"use client";

import { useActionState } from "react";

import type { SupplierFormState } from "@/app/suppliers/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";

const initialState: SupplierFormState = {};
export function SupplierSubscriptionForm({ action }: { action: (state: SupplierFormState, formData: FormData) => Promise<SupplierFormState> }) {
  const [state, formAction, isPending] = useActionState(action, initialState);
  return <form action={formAction} className="grid gap-3"><div className="grid gap-3 md:grid-cols-4"><div className="grid gap-1"><Label htmlFor="milkType">Milk Type</Label><Select id="milkType" name="milkType"><option value="COW">Cow Milk</option><option value="BUFFALO">Buffalo Milk</option></Select></div><div className="grid gap-1"><Label htmlFor="startDate">Effective start date</Label><Input id="startDate" name="startDate" required type="date" /></div><div className="grid gap-1"><Label htmlFor="costPerLitre">Cost per litre</Label><Input id="costPerLitre" inputMode="decimal" name="costPerLitre" required /></div><div className="grid gap-1"><Label htmlFor="defaultQuantity">Default quantity (L)</Label><Input id="defaultQuantity" inputMode="decimal" name="defaultQuantity" required /></div></div>{state.error ? <p className="text-sm text-red-600">{state.error}</p> : null}<Button className="w-fit" disabled={isPending} type="submit">{isPending ? "Adding…" : "Add milk subscription"}</Button></form>;
}
