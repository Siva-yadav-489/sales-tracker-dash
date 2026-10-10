"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";

import type { FormState } from "@/app/customers/actions";

type CustomerFormProps = {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  initialValues?: {
    name: string;
    email: string | null;
    phone: string;
    address: string;
    milkType: "COW" | "BUFFALO";
  };
  includeSubscription?: boolean;
};

const initialState: FormState = {};

export function CustomerForm({ action, initialValues, includeSubscription = false }: CustomerFormProps) {
  const router = useRouter();
  const [state, formAction, isPending] = useActionState(action, initialState);

  useEffect(() => {
    if (state.customerId) router.push(`/customers/${state.customerId}`);
  }, [router, state.customerId]);

  return (
    <form action={formAction} className="grid gap-4">
      <div className="grid gap-2">
        <Label htmlFor="name">Name</Label>
        <Input defaultValue={initialValues?.name} id="name" name="name" required />
      </div>
      <div className="grid gap-2"><Label htmlFor="milkType">Milk type</Label><Select defaultValue={initialValues?.milkType ?? "COW"} id="milkType" name="milkType"><option value="COW">Cow milk</option><option value="BUFFALO">Buffalo milk</option></Select></div>
      <div className="grid gap-2 md:grid-cols-2">
        <div className="grid gap-2">
          <Label htmlFor="phone">Phone</Label>
          <Input defaultValue={initialValues?.phone} id="phone" name="phone" required />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="email">Email (optional)</Label>
          <Input defaultValue={initialValues?.email ?? ""} id="email" name="email" type="email" />
        </div>
      </div>
      <div className="grid gap-2">
        <Label htmlFor="address">Address</Label>
        <textarea
          className="min-h-20 rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-zinc-600 focus:ring-2 focus:ring-zinc-200"
          defaultValue={initialValues?.address}
          id="address"
          name="address"
          required
        />
      </div>
      {includeSubscription ? <InitialSubscriptionFields /> : null}
      {state.error ? <p className="text-sm text-red-600">{state.error}</p> : null}
      <Button className="w-fit" disabled={isPending} type="submit">
        {isPending ? "Saving…" : initialValues ? "Save customer" : "Create customer"}
      </Button>
    </form>
  );
}

function InitialSubscriptionFields() {
  return (
    <fieldset className="grid gap-4 rounded-md border border-zinc-200 p-4">
      <legend className="px-1 text-sm font-semibold">Initial subscription</legend>
      <div className="grid gap-2 md:grid-cols-3">
        <div className="grid gap-2">
          <Label htmlFor="startDate">Start date</Label>
          <Input id="startDate" name="startDate" required type="date" />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="costPerLitre">Price per litre</Label>
          <Input id="costPerLitre" inputMode="decimal" name="costPerLitre" placeholder="60.00" required />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="defaultQuantity">Default quantity (L)</Label>
          <Input id="defaultQuantity" inputMode="decimal" name="defaultQuantity" placeholder="1.000" required />
        </div>
      </div>
    </fieldset>
  );
}
