"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { FieldError, RequiredMark } from "@/components/ui/field-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { indiaBusinessDate } from "@/lib/billing-utils";

import type { CustomerFormState } from "@/actions/customers/customers.types";

type CustomerFormProps = {
  action: (state: CustomerFormState, formData: FormData) => Promise<CustomerFormState>;
  customerId?: string;
  defaultStartDate?: string;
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
const INVALID_INPUT_CLASS = "border-rose-400 focus:border-rose-500 focus:ring-rose-200";

export function CustomerForm({
  action,
  customerId,
  defaultStartDate,
  initialValues,
  includeSubscription = false,
}: CustomerFormProps) {
  const router = useRouter();
  const [state, formAction, isPending] = useActionState(action, initialState);

  const [name, setName] = useState(initialValues?.name ?? "");
  const [milkType, setMilkType] = useState<"COW" | "BUFFALO">(
    initialValues?.milkType ?? "BUFFALO",
  );
  const [timePreference, setTimePreference] = useState<"MORNING" | "EVENING">(
    initialValues?.timePreference ?? "EVENING",
  );
  const [phone, setPhone] = useState(initialValues?.phone ?? "");
  const [email, setEmail] = useState(initialValues?.email ?? "");
  const [address, setAddress] = useState(initialValues?.address ?? "");
  const [dismissedErrors, setDismissedErrors] = useState<{
    source: CustomerFormState;
    fields: Record<string, boolean>;
  }>({ source: state, fields: {} });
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
  const activeDismissed =
    dismissedErrors.source === state ? dismissedErrors.fields : {};

  function getFieldError(field: string) {
    if (activeDismissed[field]) return undefined;
    return state.fieldErrors?.[field];
  }

  function clearFieldError(field: string) {
    setDismissedErrors((prev) => ({
      source: state,
      fields: {
        ...(prev.source === state ? prev.fields : {}),
        [field]: true,
      },
    }));
  }

  const hasFieldErrors = Boolean(
    state.fieldErrors && Object.keys(state.fieldErrors).length > 0,
  );
  const showGeneralBanner = Boolean(
    state.error && !state.success && !hasFieldErrors,
  );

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
    name.trim() !== (initialValues?.name ?? "").trim() ||
    milkType !== (initialValues?.milkType ?? "BUFFALO") ||
    timePreference !== (initialValues?.timePreference ?? "EVENING") ||
    phone.trim() !== (initialValues?.phone ?? "").trim() ||
    email.trim() !== (initialValues?.email ?? "").trim() ||
    address.trim() !== (initialValues?.address ?? "").trim();

  function handleDiscard() {
    if (!initialValues) return;
    setName(initialValues.name ?? "");
    setMilkType(initialValues.milkType ?? "BUFFALO");
    setTimePreference(initialValues.timePreference ?? "EVENING");
    setPhone(initialValues.phone ?? "");
    setEmail(initialValues.email ?? "");
    setAddress(initialValues.address ?? "");
  }

  const cleanedPhone = phone.replace(/\D/g, "");
  const isPhoneInvalid = Boolean(phone.trim() && cleanedPhone.length !== 10);

  const nameError = getFieldError("name");
  const milkTypeError = getFieldError("milkType");
  const timePreferenceError = getFieldError("timePreference");
  const phoneError = getFieldError("phone");
  const emailError = getFieldError("email");
  const addressError = getFieldError("address");

  return (
    <form
      action={formAction}
      className="grid gap-4"
      noValidate
      onSubmit={(e) => {
        if (isEditing && !isDirty) e.preventDefault();
      }}
    >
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
      {showGeneralBanner && (
        <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800 animate-in fade-in">
          <span className="text-base leading-none">⚠️</span>
          <div className="flex-1">
            <p className="font-bold text-rose-950">Unable to save customer</p>
            <p className="mt-0.5 text-rose-800">{state.error}</p>
          </div>
        </div>
      )}

      <div className="grid gap-1.5">
        <Label htmlFor="name">
          Full Name <RequiredMark />
        </Label>
        <Input
          aria-describedby={nameError ? "name-error" : undefined}
          aria-invalid={Boolean(nameError)}
          className={nameError ? INVALID_INPUT_CLASS : ""}
          id="name"
          name="name"
          onChange={(e) => {
            setName(e.target.value);
            clearFieldError("name");
          }}
          placeholder="e.g. Ramesh Patel"
          required
          value={name}
        />
        <FieldError id="name-error" message={nameError} />
      </div>

      <div className="grid grid-cols-2 gap-3 min-w-0">
        <div className="grid gap-1.5 min-w-0">
          <Label htmlFor="milkType">
            Milk Type <RequiredMark />
          </Label>
          <Select
            aria-describedby={milkTypeError ? "milkType-error" : undefined}
            aria-invalid={Boolean(milkTypeError)}
            className={`w-full min-w-0 ${milkTypeError ? INVALID_INPUT_CLASS : ""}`}
            id="milkType"
            name="milkType"
            onChange={(e) => {
              setMilkType(e.target.value as "COW" | "BUFFALO");
              clearFieldError("milkType");
            }}
            required
            value={milkType}
          >
            <option value="COW">Cow Milk</option>
            <option value="BUFFALO">Buffalo Milk</option>
          </Select>
          <FieldError id="milkType-error" message={milkTypeError} />
        </div>
        <div className="grid gap-1.5 min-w-0">
          <Label htmlFor="timePreference">Delivery Time</Label>
          <Select
            aria-describedby={
              timePreferenceError ? "timePreference-error" : undefined
            }
            aria-invalid={Boolean(timePreferenceError)}
            className={`w-full min-w-0 ${timePreferenceError ? INVALID_INPUT_CLASS : ""}`}
            id="timePreference"
            name="timePreference"
            onChange={(e) => {
              setTimePreference(e.target.value as "MORNING" | "EVENING");
              clearFieldError("timePreference");
            }}
            value={timePreference}
          >
            <option value="MORNING">Morning</option>
            <option value="EVENING">Evening</option>
          </Select>
          <FieldError id="timePreference-error" message={timePreferenceError} />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 min-w-0">
        <div className="grid gap-1.5 min-w-0">
          <Label htmlFor="phone">Phone (optional)</Label>
          <Input
            aria-describedby={phoneError ? "phone-error" : undefined}
            aria-invalid={Boolean(phoneError)}
            className={
              phoneError
                ? INVALID_INPUT_CLASS
                : isPhoneInvalid
                  ? "border-amber-400 focus-visible:ring-amber-400"
                  : ""
            }
            id="phone"
            name="phone"
            onChange={(e) => {
              setPhone(e.target.value);
              clearFieldError("phone");
            }}
            placeholder="9876543210"
            value={phone}
          />
          {phoneError ? (
            <FieldError id="phone-error" message={phoneError} />
          ) : isPhoneInvalid ? (
            <p className="text-[11px] font-medium text-amber-600">
              10 digits recommended
            </p>
          ) : null}
        </div>
        <div className="grid gap-1.5 min-w-0">
          <Label htmlFor="email">Email (optional)</Label>
          <Input
            aria-describedby={emailError ? "email-error" : undefined}
            aria-invalid={Boolean(emailError)}
            className={emailError ? INVALID_INPUT_CLASS : ""}
            id="email"
            name="email"
            onChange={(e) => {
              setEmail(e.target.value);
              clearFieldError("email");
            }}
            placeholder="ramesh@example.com"
            type="email"
            value={email}
          />
          <FieldError id="email-error" message={emailError} />
        </div>
      </div>

      <div className="grid gap-1.5">
        <Label htmlFor="address">Delivery Address (optional)</Label>
        <Input
          aria-describedby={addressError ? "address-error" : undefined}
          aria-invalid={Boolean(addressError)}
          className={addressError ? INVALID_INPUT_CLASS : ""}
          id="address"
          name="address"
          onChange={(e) => {
            setAddress(e.target.value);
            clearFieldError("address");
          }}
          placeholder="Flat 204, Green Heights, Main Road"
          value={address}
        />
        <FieldError id="address-error" message={addressError} />
      </div>

      {includeSubscription ? (
        <InitialSubscriptionFields
          clearFieldError={clearFieldError}
          defaultStartDate={defaultStartDate}
          getFieldError={getFieldError}
        />
      ) : null}

      {isEditing ? (
        <div className="flex flex-wrap items-center gap-2 pt-2">
          <Button
            className="w-fit"
            disabled={isPending || !isDirty}
            type="submit"
          >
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

function InitialSubscriptionFields({
  defaultStartDate,
  getFieldError,
  clearFieldError,
}: {
  defaultStartDate?: string;
  getFieldError: (field: string) => string | undefined;
  clearFieldError: (field: string) => void;
}) {
  const [startDate, setStartDate] = useState(
    () => defaultStartDate ?? indiaBusinessDate(),
  );
  const [cost, setCost] = useState("");
  const [qty, setQty] = useState("");

  const costLiveInvalid = Boolean(
    cost && (Number.isNaN(Number(cost)) || Number(cost) <= 0),
  );
  const qtyLiveInvalid = Boolean(
    qty && (Number.isNaN(Number(qty)) || Number(qty) <= 0),
  );

  const startDateError = getFieldError("startDate");
  const costError =
    getFieldError("costPerLitre") ??
    (costLiveInvalid ? "Enter a positive price greater than 0." : undefined);
  const qtyError =
    getFieldError("defaultQuantity") ??
    (qtyLiveInvalid ? "Enter a positive quantity greater than 0." : undefined);

  return (
    <fieldset className="grid gap-4 rounded-2xl border border-gray-200/90 bg-gray-50/60 p-5">
      <legend className="px-2 text-xs font-semibold uppercase tracking-wider text-gray-500">
        Initial Subscription
      </legend>
      <div className="grid gap-3">
        <div className="grid gap-1 min-w-0 max-w-full">
          <Label htmlFor="startDate">
            Start date <RequiredMark />
          </Label>
          <Input
            aria-describedby={startDateError ? "startDate-error" : undefined}
            aria-invalid={Boolean(startDateError)}
            className={`w-full min-w-0 max-w-full block ${startDateError ? INVALID_INPUT_CLASS : ""}`}
            id="startDate"
            name="startDate"
            onChange={(e) => {
              setStartDate(e.target.value);
              clearFieldError("startDate");
            }}
            required
            type="date"
            value={startDate}
          />
          <FieldError id="startDate-error" message={startDateError} />
        </div>
        <div className="grid grid-cols-2 gap-3 min-w-0">
          <div className="grid gap-1 min-w-0">
            <Label htmlFor="costPerLitre">
              Price per litre (₹) <RequiredMark />
            </Label>
            <Input
              aria-describedby={costError ? "costPerLitre-error" : undefined}
              aria-invalid={Boolean(costError)}
              className={`w-full min-w-0 ${costError ? INVALID_INPUT_CLASS : ""}`}
              id="costPerLitre"
              inputMode="decimal"
              name="costPerLitre"
              onChange={(e) => {
                setCost(e.target.value);
                clearFieldError("costPerLitre");
              }}
              placeholder="60.00"
              required
              value={cost}
            />
            <FieldError id="costPerLitre-error" message={costError} />
          </div>
          <div className="grid gap-1 min-w-0">
            <Label htmlFor="defaultQuantity">
              Default quantity (L) <RequiredMark />
            </Label>
            <Input
              aria-describedby={qtyError ? "defaultQuantity-error" : undefined}
              aria-invalid={Boolean(qtyError)}
              className={`w-full min-w-0 ${qtyError ? INVALID_INPUT_CLASS : ""}`}
              id="defaultQuantity"
              inputMode="decimal"
              name="defaultQuantity"
              onChange={(e) => {
                setQty(e.target.value);
                clearFieldError("defaultQuantity");
              }}
              placeholder="1.000"
              required
              value={qty}
            />
            <FieldError id="defaultQuantity-error" message={qtyError} />
          </div>
        </div>
      </div>
    </fieldset>
  );
}
