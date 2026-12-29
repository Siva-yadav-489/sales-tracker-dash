"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import type { SupplierFormState } from "@/actions/suppliers/suppliers.types";
import { Button } from "@/components/ui/button";
import { FieldError, RequiredMark } from "@/components/ui/field-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { indiaBusinessDate } from "@/lib/billing-utils";
import { trimTrailingZeros } from "@/lib/customer-validation";

type SubscriptionDefaults = {
  costPerLitre: string;
  defaultQuantity: string;
};

const initialState: SupplierFormState = { success: false };
const INVALID_INPUT_CLASS = "border-rose-400 focus:border-rose-500 focus:ring-rose-200";

export function SupplierSubscriptionForm({
  action,
  supplierId,
  defaultStartDate,
  defaultMilkType = "COW",
  currentSubscriptions,
}: {
  action: (state: SupplierFormState, formData: FormData) => Promise<SupplierFormState>;
  supplierId?: string;
  defaultStartDate?: string;
  defaultMilkType?: "COW" | "BUFFALO";
  currentSubscriptions?: {
    COW?: SubscriptionDefaults;
    BUFFALO?: SubscriptionDefaults;
  };
}) {
  const router = useRouter();
  const [state, formAction, isPending] = useActionState(action, initialState);

  const initialDefaults = currentSubscriptions?.[defaultMilkType];
  const [milkType, setMilkType] = useState<"COW" | "BUFFALO">(defaultMilkType);
  const [costPerLitre, setCostPerLitre] = useState(
    initialDefaults?.costPerLitre ?? "",
  );
  const [defaultQuantity, setDefaultQuantity] = useState(
    initialDefaults?.defaultQuantity ?? "",
  );
  const [startDate, setStartDate] = useState(
    () => defaultStartDate ?? indiaBusinessDate(),
  );
  const [dismissedErrors, setDismissedErrors] = useState<{
    source: SupplierFormState;
    fields: Record<string, boolean>;
  }>({ source: state, fields: {} });

  const activeDismissed =
    dismissedErrors.source === state ? dismissedErrors.fields : {};

  function getFieldError(field: string) {
    if (activeDismissed[field]) return undefined;
    return state.fieldErrors?.[field];
  }

  function clearFieldError(fields: string | string[]) {
    const keys = Array.isArray(fields) ? fields : [fields];
    setDismissedErrors((prev) => {
      const next = { ...(prev.source === state ? prev.fields : {}) };
      for (const key of keys) {
        next[key] = true;
      }
      return { source: state, fields: next };
    });
  }

  useEffect(() => {
    if (state.success && state.data?.supplierId) {
      router.push(`/suppliers/${state.data.supplierId}`);
    }
  }, [router, state.success, state.data?.supplierId]);

  const costLiveInvalid = Boolean(
    costPerLitre &&
      (Number.isNaN(Number(costPerLitre)) || Number(costPerLitre) <= 0),
  );
  const qtyLiveInvalid = Boolean(
    defaultQuantity &&
      (Number.isNaN(Number(defaultQuantity)) || Number(defaultQuantity) <= 0),
  );

  const milkTypeError = getFieldError("milkType");
  const costError =
    getFieldError("costPerLitre") ??
    (costLiveInvalid ? "Enter a positive price greater than 0." : undefined);
  const qtyError =
    getFieldError("defaultQuantity") ??
    (qtyLiveInvalid ? "Enter a positive quantity greater than 0." : undefined);
  const startDateError = getFieldError("startDate");

  const currentForSelected = currentSubscriptions?.[milkType];
  const isDirty =
    !currentForSelected ||
    trimTrailingZeros(costPerLitre.trim()) !==
      trimTrailingZeros(currentForSelected.costPerLitre.trim()) ||
    trimTrailingZeros(defaultQuantity.trim()) !==
      trimTrailingZeros(currentForSelected.defaultQuantity.trim());

  const hasFieldErrors = Boolean(
    state.fieldErrors && Object.keys(state.fieldErrors).length > 0,
  );

  function handleMilkTypeChange(nextMilkType: "COW" | "BUFFALO") {
    setMilkType(nextMilkType);
    const nextDefaults = currentSubscriptions?.[nextMilkType];
    setCostPerLitre(nextDefaults?.costPerLitre ?? "");
    setDefaultQuantity(nextDefaults?.defaultQuantity ?? "");
    clearFieldError(["milkType", "costPerLitre", "defaultQuantity"]);
  }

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
        <div className="grid grid-cols-2 gap-3 min-w-0">
          <div className="grid gap-1 min-w-0">
            <Label htmlFor="milkType">
              Milk Type <RequiredMark />
            </Label>
            <Select
              aria-describedby={milkTypeError ? "milkType-error" : undefined}
              aria-invalid={Boolean(milkTypeError)}
              className={`w-full min-w-0 ${milkTypeError ? INVALID_INPUT_CLASS : ""}`}
              id="milkType"
              name="milkType"
              onChange={(e) =>
                handleMilkTypeChange(e.target.value as "COW" | "BUFFALO")
              }
              required
              value={milkType}
            >
              <option value="COW">Cow Milk</option>
              <option value="BUFFALO">Buffalo Milk</option>
            </Select>
            <FieldError id="milkType-error" message={milkTypeError} />
          </div>
          <div className="grid gap-1 min-w-0">
            <Label htmlFor="costPerLitre">
              Cost / Litre (₹) <RequiredMark />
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
              placeholder="45.00"
              required
              value={costPerLitre}
            />
            <FieldError id="costPerLitre-error" message={costError} />
          </div>
        </div>

        <div className="grid gap-1 min-w-0">
          <Label htmlFor="defaultQuantity">
            Default Quantity (L) <RequiredMark />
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
        {supplierId ? (
          <Button
            className="w-fit"
            disabled={isPending}
            onClick={() => router.push(`/suppliers/${supplierId}`)}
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
