"use client";

import { useActionState, useEffect, useState } from "react";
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

  const [name, setName] = useState(initialValues?.name ?? "");
  const [milkType, setMilkType] = useState<"COW" | "BUFFALO">(initialValues?.milkType ?? "COW");
  const [phone, setPhone] = useState(initialValues?.phone ?? "");
  const [email, setEmail] = useState(initialValues?.email ?? "");
  const [address, setAddress] = useState(initialValues?.address ?? "");

  const isEditing = Boolean(initialValues);
  const isDirty = !isEditing || (
    name !== (initialValues?.name ?? "") ||
    milkType !== (initialValues?.milkType ?? "COW") ||
    phone !== (initialValues?.phone ?? "") ||
    email !== (initialValues?.email ?? "") ||
    address !== (initialValues?.address ?? "")
  );

  function handleDiscard() {
    if (!initialValues) return;
    setName(initialValues.name ?? "");
    setMilkType(initialValues.milkType ?? "COW");
    setPhone(initialValues.phone ?? "");
    setEmail(initialValues.email ?? "");
    setAddress(initialValues.address ?? "");
  }

  useEffect(() => {
    if (state.customerId) router.push(`/customers/${state.customerId}`);
  }, [router, state.customerId]);

  return (
    <form action={formAction} className="grid gap-4">
      <div className="grid gap-2">
        <Label htmlFor="name">Name</Label>
        <Input
          id="name"
          name="name"
          onChange={(e) => setName(e.target.value)}
          required
          value={name}
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="milkType">Milk type</Label>
        <Select
          id="milkType"
          name="milkType"
          onChange={(e) => setMilkType(e.target.value as "COW" | "BUFFALO")}
          value={milkType}
        >
          <option value="COW">Cow milk</option>
          <option value="BUFFALO">Buffalo milk</option>
        </Select>
      </div>
      <div className="grid gap-2 md:grid-cols-2">
        <div className="grid gap-2">
          <Label htmlFor="phone">Phone</Label>
          <Input
            id="phone"
            name="phone"
            onChange={(e) => setPhone(e.target.value)}
            required
            value={phone}
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="email">Email (optional)</Label>
          <Input
            id="email"
            name="email"
            onChange={(e) => setEmail(e.target.value)}
            type="email"
            value={email}
          />
        </div>
      </div>
      <div className="grid gap-2">
        <Label htmlFor="address">Address</Label>
        <textarea
          className="min-h-20 rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-zinc-600 focus:ring-2 focus:ring-zinc-200"
          id="address"
          name="address"
          onChange={(e) => setAddress(e.target.value)}
          required
          value={address}
        />
      </div>
      {includeSubscription ? <InitialSubscriptionFields /> : null}
      {state.error ? <p className="text-sm text-red-600">{state.error}</p> : null}
      {isEditing ? (
        isDirty ? (
          <div className="flex flex-wrap items-center gap-2 pt-1 animate-in fade-in">
            <Button className="w-fit" disabled={isPending} type="submit">
              {isPending ? "Saving…" : "Save customer"}
            </Button>
            <Button
              className="w-fit"
              disabled={isPending}
              onClick={handleDiscard}
              type="button"
              variant="outline"
            >
              Discard changes
            </Button>
          </div>
        ) : (
          <p className="text-xs text-zinc-500 italic">No unsaved changes.</p>
        )
      ) : (
        <Button className="w-fit" disabled={isPending} type="submit">
          {isPending ? "Creating…" : "Create customer"}
        </Button>
      )}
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
