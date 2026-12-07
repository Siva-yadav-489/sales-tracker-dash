"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";

import type { SupplierFormState } from "@/actions/suppliers/suppliers.types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";

const initialState: SupplierFormState = { success: false };

export function SupplierSubscriptionForm({
  action,
  supplierId,
}: {
  action: (state: SupplierFormState, formData: FormData) => Promise<SupplierFormState>;
  supplierId?: string;
}) {
  const router = useRouter();
  const [state, formAction, isPending] = useActionState(action, initialState);

  useEffect(() => {
    if (state.success && state.data?.supplierId) {
      router.push(`/suppliers/${state.data.supplierId}`);
    }
  }, [router, state.success, state.data?.supplierId]);

  return (
    <form action={formAction} className="grid gap-4">
      <div className="grid gap-3">
        <div className="grid grid-cols-2 gap-3 min-w-0">
          <div className="grid gap-1 min-w-0">
            <Label htmlFor="milkType">Milk Type</Label>
            <Select id="milkType" name="milkType" className="w-full min-w-0">
              <option value="COW">Cow Milk</option>
              <option value="BUFFALO">Buffalo Milk</option>
            </Select>
          </div>
          <div className="grid gap-1 min-w-0">
            <Label htmlFor="costPerLitre">Cost / Litre (₹)</Label>
            <Input
              id="costPerLitre"
              inputMode="decimal"
              name="costPerLitre"
              required
              placeholder="45.00"
              className="w-full min-w-0"
            />
          </div>
        </div>

        <div className="grid gap-1 min-w-0">
          <Label htmlFor="defaultQuantity">Default Quantity (L)</Label>
          <Input
            id="defaultQuantity"
            inputMode="decimal"
            name="defaultQuantity"
            required
            placeholder="1.000"
            className="w-full min-w-0"
          />
        </div>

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
      </div>

      {state.error ? <p className="text-sm text-red-600 font-medium">{state.error}</p> : null}

      <div className="flex items-center gap-3 pt-2">
        <Button className="w-fit" disabled={isPending} type="submit">
          {isPending ? "Updating…" : "Update subscription"}
        </Button>
        {supplierId ? (
          <Button
            type="button"
            variant="outline"
            className="w-fit"
            onClick={() => router.push(`/suppliers/${supplierId}`)}
            disabled={isPending}
          >
            Cancel
          </Button>
        ) : null}
      </div>
    </form>
  );
}
