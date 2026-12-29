"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { FieldError, RequiredMark } from "@/components/ui/field-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { indiaBusinessDate } from "@/lib/billing-utils";
import { trimTrailingZeros } from "@/lib/customer-validation";

import type { CustomerFormState } from "@/actions/customers/customers.types";

const initialState: CustomerFormState = { success: false };
const INVALID_INPUT_CLASS = "border-rose-400 focus:border-rose-500 focus:ring-rose-200";

export function SubscriptionForm({
  action,
  customerId,
  defaultStartDate,
  initialValues,
}: {
  action: (state: CustomerFormState, formData: FormData) => Promise<CustomerFormState>;
  customerId?: string;
  defaultStartDate?: string;
  initialValues?: {
    costPerLitre: string;
    defaultQuantity: string;
  };
}) {
  const router = useRouter();
  const [state, formAction, isPending] = useActionState(action, initialState);

  const [startDate, setStartDate] = useState(
    () => defaultStartDate ?? indiaBusinessDate(),
  );
  const [costPerLitre, setCostPerLitre] = useState(
    initialValues?.costPerLitre ?? "",
  );
  const [defaultQuantity, setDefaultQuantity] = useState(
    initialValues?.defaultQuantity ?? "",
  );
  const [dismissedErrors, setDismissedErrors] = useState<{
    source: CustomerFormState;
    fields: Record<string, boolean>;
  }>({ source: state, fields: {} });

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

  useEffect(() => {
    if (state.success && state.data?.customerId) {
      router.push(`/customers/${state.data.customerId}`);
    }
  }, [router, state.success, state.data?.customerId]);

  const costLiveInvalid = Boolean(
    costPerLitre &&
      (Number.isNaN(Number(costPerLitre)) || Number(costPerLitre) <= 0),
  );
  const qtyLiveInvalid = Boolean(
    defaultQuantity &&
      (Number.isNaN(Number(defaultQuantity)) || Number(defaultQuantity) <= 0),
  );

  const startDateError = getFieldError("startDate");
  const costError =
    getFieldError("costPerLitre") ??
    (costLiveInvalid ? "Enter a positive price greater than 0." : undefined);
  const qtyError =
    getFieldError("defaultQuantity") ??
    (qtyLiveInvalid ? "Enter a positive quantity greater than 0." : undefined);

  const isDirty =
    !initialValues ||
    trimTrailingZeros(costPerLitre.trim()) !==
      trimTrailingZeros(initialValues.costPerLitre.trim()) ||
    trimTrailingZeros(defaultQuantity.trim()) !==
      trimTrailingZeros(initialValues.defaultQuantity.trim());

  const hasFieldErrors = Boolean(
    state.fieldErrors && Object.keys(state.fieldErrors).length > 0,
  );

  return (
    <form
      action={formAction}
      className="grid gap-4"
      noValidate
      onSubmit={(e) => {
        if (!isDirty) e.preventDefault();
      }}
    >
      <div className="grid gap-3">
        <div className="grid gap-1 min-w-0 max-w-full">
          <Label htmlFor="startDate">
            Effective start date <RequiredMark />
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
                setCostPerLitre(e.target.value);
                clearFieldError("costPerLitre");
              }}
              placeholder="60.00"
              required
              value={costPerLitre}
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
                setDefaultQuantity(e.target.value);
                clearFieldError("defaultQuantity");
              }}
              placeholder="1.000"
              required
              value={defaultQuantity}
            />
            <FieldError id="defaultQuantity-error" message={qtyError} />
          </div>
        </div>
      </div>

      {state.error && !hasFieldErrors ? (
        <p className="text-sm font-medium text-rose-600" role="alert">
          {state.error}
        </p>
      ) : null}

      <div className="flex items-center gap-3 pt-2">
        <Button
          className="w-fit"
          disabled={isPending || !isDirty}
          type="submit"
        >
          {isPending ? "Updating…" : "Update subscription"}
        </Button>
        {customerId ? (
          <Button
            className="w-fit"
            disabled={isPending}
            onClick={() => router.push(`/customers/${customerId}`)}
            type="button"
            variant="outline"
          >
            Cancel
          </Button>
        ) : null}
      </div>
    </form>
  );
}
