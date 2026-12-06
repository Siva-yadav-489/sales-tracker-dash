"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import type { FormState } from "@/app/actions/customers/actions";

const initialState: FormState = {};

export function SubscriptionForm({
  action,
  customerId,
}: {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  customerId?: string;
}) {
  const router = useRouter();
  const [state, formAction, isPending] = useActionState(action, initialState);

  useEffect(() => {
    if (state.customerId) {
      router.push(`/customers/${state.customerId}`);
    }
  }, [router, state.customerId]);

  return (
    <form action={formAction} className="grid gap-4">
      <div className="grid gap-3">
        <div className="grid gap-1 min-w-0 max-w-full">
          <Label htmlFor="startDate">Effective start date</Label>
          <Input
            id="startDate"
            name="startDate"
            required
            type="date"
            className="w-full min-w-0 max-w-full block"
          />
        </div>
        <div className="grid grid-cols-2 gap-3 min-w-0">
          <div className="grid gap-1 min-w-0">
            <Label htmlFor="costPerLitre">Price per litre (₹)</Label>
            <Input
              id="costPerLitre"
              inputMode="decimal"
              name="costPerLitre"
              required
              placeholder="60.00"
              className="w-full min-w-0"
            />
          </div>
          <div className="grid gap-1 min-w-0">
            <Label htmlFor="defaultQuantity">Default quantity (L)</Label>
            <Input
              id="defaultQuantity"
              inputMode="decimal"
              name="defaultQuantity"
              required
              placeholder="1.000"
              className="w-full min-w-0"
            />
          </div>
        </div>
      </div>

      {state.error ? <p className="text-sm text-red-600 font-medium">{state.error}</p> : null}

      <div className="flex items-center gap-3 pt-2">
        <Button className="w-fit" disabled={isPending} type="submit">
          {isPending ? "Updating…" : "Update subscription"}
        </Button>
        {customerId ? (
          <Button
            type="button"
            variant="outline"
            className="w-fit"
            onClick={() => router.push(`/customers/${customerId}`)}
            disabled={isPending}
          >
            Cancel
          </Button>
        ) : null}
      </div>
    </form>
  );
}
