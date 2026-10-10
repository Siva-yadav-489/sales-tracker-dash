"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import type { FormState } from "@/app/customers/actions";

const initialState: FormState = {};

export function SubscriptionForm({
  action,
}: {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
}) {
  const [state, formAction, isPending] = useActionState(action, initialState);

  return (
    <form action={formAction} className="grid gap-3">
      <div className="grid gap-3 md:grid-cols-3">
        <div className="grid gap-1">
          <Label htmlFor="startDate">Effective start date</Label>
          <Input id="startDate" name="startDate" required type="date" />
        </div>
        <div className="grid gap-1">
          <Label htmlFor="costPerLitre">Price per litre</Label>
          <Input id="costPerLitre" inputMode="decimal" name="costPerLitre" required />
        </div>
        <div className="grid gap-1">
          <Label htmlFor="defaultQuantity">Default quantity (L)</Label>
          <Input id="defaultQuantity" inputMode="decimal" name="defaultQuantity" required />
        </div>
      </div>
      {state.error ? <p className="text-sm text-red-600">{state.error}</p> : null}
      <Button className="w-fit" disabled={isPending} type="submit">
        {isPending ? "Adding…" : "Add new subscription"}
      </Button>
    </form>
  );
}
