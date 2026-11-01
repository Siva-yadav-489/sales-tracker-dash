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
  customerId?: string;
  initialValues?: {
    name: string;
    email: string | null;
    phone?: string | null;
    address?: string | null;
    milkType: "COW" | "BUFFALO";
    timePreference?: "MORNING" | "EVENING";
  };
  includeSubscription?: boolean;
};

const initialState: FormState = {};

export function CustomerForm({
  action,
  customerId,
  initialValues,
  includeSubscription = false,
}: CustomerFormProps) {
  const router = useRouter();
  const [state, formAction, isPending] = useActionState(action, initialState);

  const [name, setName] = useState(initialValues?.name ?? "");
  const [milkType, setMilkType] = useState<"COW" | "BUFFALO">(
    initialValues?.milkType ?? "COW",
  );
  const [timePreference, setTimePreference] = useState<"MORNING" | "EVENING">(
    initialValues?.timePreference ?? "EVENING",
  );
  const [phone, setPhone] = useState(initialValues?.phone ?? "");
  const [email, setEmail] = useState(initialValues?.email ?? "");
  const [address, setAddress] = useState(initialValues?.address ?? "");

  const isEditing = Boolean(initialValues);
  const isDirty =
    !isEditing ||
    name !== (initialValues?.name ?? "") ||
    milkType !== (initialValues?.milkType ?? "COW") ||
    timePreference !== (initialValues?.timePreference ?? "EVENING") ||
    phone !== (initialValues?.phone ?? "") ||
    email !== (initialValues?.email ?? "") ||
    address !== (initialValues?.address ?? "");

  function handleDiscard() {
    if (!initialValues) return;
    setName(initialValues.name ?? "");
    setMilkType(initialValues.milkType ?? "COW");
    setTimePreference(initialValues.timePreference ?? "EVENING");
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
      <div className="grid grid-cols-2 gap-3 min-w-0">
        <div className="grid gap-2 min-w-0">
          <Label htmlFor="milkType">Milk Type</Label>
          <Select
            id="milkType"
            name="milkType"
            onChange={(e) => setMilkType(e.target.value as "COW" | "BUFFALO")}
            value={milkType}
            className="w-full min-w-0"
          >
            <option value="COW">Cow Milk</option>
            <option value="BUFFALO">Buffalo Milk</option>
          </Select>
        </div>
        <div className="grid gap-2 min-w-0">
          <Label htmlFor="timePreference">Delivery Time</Label>
          <Select
            id="timePreference"
            name="timePreference"
            onChange={(e) =>
              setTimePreference(e.target.value as "MORNING" | "EVENING")
            }
            value={timePreference}
            className="w-full min-w-0"
          >
            <option value="MORNING">Morning</option>
            <option value="EVENING">Evening</option>
          </Select>
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="grid gap-2 min-w-0">
          <Label htmlFor="phone">Phone (optional)</Label>
          <Input
            id="phone"
            name="phone"
            onChange={(e) => setPhone(e.target.value)}
            value={phone}
          />
        </div>
        <div className="grid gap-2 min-w-0">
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
        <Label htmlFor="address">Address (optional)</Label>
        <textarea
          className="min-h-24 rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 shadow-xs outline-none transition-all placeholder:text-gray-400 focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/20"
          id="address"
          name="address"
          onChange={(e) => setAddress(e.target.value)}
          value={address}
        />
      </div>
      {includeSubscription ? <InitialSubscriptionFields /> : null}
      {state.error ? (
        <p className="text-sm text-red-600 font-medium">{state.error}</p>
      ) : null}
      {isEditing ? (
        <div className="flex flex-wrap items-center gap-2 pt-2">
          <Button className="w-fit" disabled={isPending} type="submit">
            {isPending ? "Saving…" : "Save customer"}
          </Button>
          <Button
            className="w-fit"
            disabled={isPending}
            onClick={() =>
              router.push(
                customerId ? `/customers/${customerId}` : "/customers",
              )
            }
            type="button"
            variant="outline"
          >
            Cancel
          </Button>
          {isDirty ? (
            <Button
              className="w-fit border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-100"
              disabled={isPending}
              onClick={handleDiscard}
              type="button"
              variant="outline"
            >
              Reset
            </Button>
          ) : null}
        </div>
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
    <fieldset className="grid gap-4 rounded-2xl border border-gray-200/90 bg-gray-50/60 p-5">
      <legend className="px-2 text-xs font-semibold uppercase tracking-wider text-gray-500">
        Initial Subscription
      </legend>
      <div className="grid gap-3">
        <div className="grid gap-1 min-w-0 max-w-full">
          <Label htmlFor="startDate">Start date</Label>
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
              placeholder="60.00"
              required
              className="w-full min-w-0"
            />
          </div>
          <div className="grid gap-1 min-w-0">
            <Label htmlFor="defaultQuantity">Default quantity (L)</Label>
            <Input
              id="defaultQuantity"
              inputMode="decimal"
              name="defaultQuantity"
              placeholder="1.000"
              required
              className="w-full min-w-0"
            />
          </div>
        </div>
      </div>
    </fieldset>
  );
}
