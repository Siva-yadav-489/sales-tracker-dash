"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";

import type { CustomerFormState } from "@/actions/customers/customers.types";

type CustomerFormProps = {
  action: (state: CustomerFormState, formData: FormData) => Promise<CustomerFormState>;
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

const initialState: CustomerFormState = { success: false };
const DRAFT_KEY = "milkkaatha_draft_customer";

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
  const [hasDraft, setHasDraft] = useState(() => {
    if (initialValues) return false;
    if (typeof window !== "undefined") {
      try {
        const raw = sessionStorage.getItem(DRAFT_KEY);
        return Boolean(raw && JSON.parse(raw).name);
      } catch {
        return false;
      }
    }
    return false;
  });

  const isEditing = Boolean(initialValues);

  function handleRestoreDraft() {
    if (typeof window !== "undefined") {
      try {
        const raw = sessionStorage.getItem(DRAFT_KEY);
        if (raw) {
          const draft = JSON.parse(raw);
          if (draft.name) setName(draft.name);
          if (draft.milkType) setMilkType(draft.milkType);
          if (draft.timePreference) setTimePreference(draft.timePreference);
          if (draft.phone) setPhone(draft.phone);
          if (draft.email) setEmail(draft.email);
          if (draft.address) setAddress(draft.address);
        }
      } catch {
        // ignore
      }
    }
    setHasDraft(false);
  }

  function handleDiscardDraft() {
    setHasDraft(false);
    if (typeof window !== "undefined") {
      sessionStorage.removeItem(DRAFT_KEY);
    }
  }

  // Persist draft on edit
  useEffect(() => {
    if (!isEditing && typeof window !== "undefined") {
      if (name || phone || address || email) {
        sessionStorage.setItem(
          DRAFT_KEY,
          JSON.stringify({ name, milkType, timePreference, phone, email, address }),
        );
      }
    }
  }, [isEditing, name, milkType, timePreference, phone, email, address]);

  // Clear draft on successful creation
  useEffect(() => {
    if (state.success && state.data?.customerId) {
      if (typeof window !== "undefined") {
        sessionStorage.removeItem(DRAFT_KEY);
      }
      router.push(`/customers/${state.data.customerId}?created=true`);
    }
  }, [router, state.success, state.data?.customerId]);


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

  const cleanedPhone = phone.replace(/\D/g, "");
  const isPhoneInvalid = Boolean(phone.trim() && cleanedPhone.length !== 10);

  return (
    <form action={formAction} className="grid gap-4">
      {/* Session Expired / Restored Draft Banner */}
      {hasDraft && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-900 animate-in fade-in">
          <span>We found an unsaved draft from your previous session.</span>
          <div className="flex items-center gap-2">
            <button
              className="font-bold text-emerald-950 underline cursor-pointer"
              onClick={handleRestoreDraft}
              type="button"
            >
              Restore Draft
            </button>
            <span className="text-emerald-400">·</span>
            <button
              className="text-emerald-700 hover:text-emerald-950 cursor-pointer"
              onClick={handleDiscardDraft}
              type="button"
            >
              Discard
            </button>
          </div>
        </div>
      )}

      {/* Actionable Error State Banner */}
      {state.error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800 animate-in fade-in">
          <span className="text-base leading-none">⚠️</span>
          <div className="flex-1">
            <p className="font-bold text-rose-950">Unable to save customer</p>
            <p className="mt-0.5 text-rose-800">{state.error}</p>
          </div>
        </div>
      )}

      <div className="grid gap-1.5">
        <Label htmlFor="name">Full Name <span className="text-rose-500">*</span></Label>
        <Input
          id="name"
          name="name"
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Ramesh Patel"
          required
          value={name}
        />
      </div>

      <div className="grid grid-cols-2 gap-3 min-w-0">
        <div className="grid gap-1.5 min-w-0">
          <Label htmlFor="milkType">Milk Type</Label>
          <Select
            className="w-full min-w-0"
            id="milkType"
            name="milkType"
            onChange={(e) => setMilkType(e.target.value as "COW" | "BUFFALO")}
            value={milkType}
          >
            <option value="COW">Cow Milk</option>
            <option value="BUFFALO">Buffalo Milk</option>
          </Select>
        </div>
        <div className="grid gap-1.5 min-w-0">
          <Label htmlFor="timePreference">Delivery Time</Label>
          <Select
            className="w-full min-w-0"
            id="timePreference"
            name="timePreference"
            onChange={(e) =>
              setTimePreference(e.target.value as "MORNING" | "EVENING")
            }
            value={timePreference}
          >
            <option value="MORNING">Morning</option>
            <option value="EVENING">Evening</option>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 min-w-0">
        <div className="grid gap-1.5 min-w-0">
          <div className="flex items-center justify-between">
            <Label htmlFor="phone">Phone (optional)</Label>
            {isPhoneInvalid && (
              <span className="text-[10px] text-amber-600 font-semibold">10 digits required</span>
            )}
          </div>
          <Input
            className={isPhoneInvalid ? "border-amber-400 focus-visible:ring-amber-400" : ""}
            id="phone"
            name="phone"
            onChange={(e) => setPhone(e.target.value)}
            placeholder="9876543210"
            value={phone}
          />
        </div>
        <div className="grid gap-1.5 min-w-0">
          <Label htmlFor="email">Email (optional)</Label>
          <Input
            id="email"
            name="email"
            onChange={(e) => setEmail(e.target.value)}
            placeholder="ramesh@example.com"
            type="email"
            value={email}
          />
        </div>
      </div>

      <div className="grid gap-1.5">
        <Label htmlFor="address">Delivery Address (optional)</Label>
        <Input
          id="address"
          name="address"
          onChange={(e) => setAddress(e.target.value)}
          placeholder="Flat 204, Green Heights, Main Road"
          value={address}
        />
      </div>

      {includeSubscription ? <InitialSubscriptionFields /> : null}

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
  const [cost, setCost] = useState("");
  const [qty, setQty] = useState("");

  const costInvalid = Boolean(cost && (isNaN(Number(cost)) || Number(cost) <= 0));
  const qtyInvalid = Boolean(qty && (isNaN(Number(qty)) || Number(qty) <= 0));

  return (
    <fieldset className="grid gap-4 rounded-2xl border border-gray-200/90 bg-gray-50/60 p-5">
      <legend className="px-2 text-xs font-semibold uppercase tracking-wider text-gray-500">
        Initial Subscription
      </legend>
      <div className="grid gap-3">
        <div className="grid gap-1 min-w-0 max-w-full">
          <Label htmlFor="startDate">Start date <span className="text-rose-500">*</span></Label>
          <Input
            className="w-full min-w-0 max-w-full block"
            id="startDate"
            name="startDate"
            required
            type="date"
          />
        </div>
        <div className="grid grid-cols-2 gap-3 min-w-0">
          <div className="grid gap-1 min-w-0">
            <div className="flex items-center justify-between">
              <Label htmlFor="costPerLitre">Price per litre (₹) <span className="text-rose-500">*</span></Label>
              {costInvalid && <span className="text-[10px] text-rose-600 font-semibold">&gt; 0</span>}
            </div>
            <Input
              className={`w-full min-w-0 ${costInvalid ? "border-rose-400 focus-visible:ring-rose-400" : ""}`}
              id="costPerLitre"
              inputMode="decimal"
              name="costPerLitre"
              onChange={(e) => setCost(e.target.value)}
              placeholder="60.00"
              required
              value={cost}
            />
          </div>
          <div className="grid gap-1 min-w-0">
            <div className="flex items-center justify-between">
              <Label htmlFor="defaultQuantity">Default quantity (L) <span className="text-rose-500">*</span></Label>
              {qtyInvalid && <span className="text-[10px] text-rose-600 font-semibold">&gt; 0</span>}
            </div>
            <Input
              className={`w-full min-w-0 ${qtyInvalid ? "border-rose-400 focus-visible:ring-rose-400" : ""}`}
              id="defaultQuantity"
              inputMode="decimal"
              name="defaultQuantity"
              onChange={(e) => setQty(e.target.value)}
              placeholder="1.000"
              required
              value={qty}
            />
          </div>
        </div>
      </div>
    </fieldset>
  );
}
