"use client";

import { useActionState } from "react";

import type { BillingActionState } from "@/app/billing/actions";
import { Button } from "@/components/ui/button";

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const initialState: BillingActionState = {};

export function GenerateInvoicesForm({
  action,
  month,
  year,
  disabled = false,
  disabledReason,
}: {
  action: (state: BillingActionState, formData: FormData) => Promise<BillingActionState>;
  month: number;
  year: number;
  disabled?: boolean;
  disabledReason?: string;
}) {
  const [state, formAction, isPending] = useActionState(action, initialState);
  const monthName = MONTH_NAMES[month - 1] || "";

  return (
    <form action={formAction} className="flex flex-col sm:flex-row sm:items-center gap-3">
      <input name="month" type="hidden" value={month} />
      <input name="year" type="hidden" value={year} />

      <Button
        disabled={isPending || disabled}
        type="submit"
        className="w-full sm:w-auto"
      >
        {isPending
          ? `Generating ${monthName} ${year}…`
          : `Generate Invoices for ${monthName} ${year}`}
      </Button>

      {disabledReason ? (
        <span className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 font-medium">
          {disabledReason}
        </span>
      ) : null}

      {state.error ? (
        <p className="text-xs font-semibold text-rose-600 sm:text-sm">{state.error}</p>
      ) : null}
      {state.message ? (
        <p className="text-xs font-semibold text-emerald-700 sm:text-sm">{state.message}</p>
      ) : null}
    </form>
  );
}
