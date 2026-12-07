"use client";

import { useState, useEffect, useActionState, startTransition } from "react";

import type { BillingActionState } from "@/actions/billing/billing.types";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

const SHORT_MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const initialState: BillingActionState = { success: false };

export function GenerateInvoicesForm({
  action,
  month,
  year,
  disabled = false,
  disabledReason,
  onPendingChange,
}: {
  action: (state: BillingActionState, formData: FormData) => Promise<BillingActionState>;
  month: number;
  year: number;
  disabled?: boolean;
  disabledReason?: string;
  onPendingChange?: (pending: boolean) => void;
}) {
  const [state, formAction, isPending] = useActionState(action, initialState);
  const [showConfirm, setShowConfirm] = useState(false);
  const shortMonth = SHORT_MONTH_NAMES[month - 1] || "";

  useEffect(() => {
    onPendingChange?.(isPending);
  }, [isPending, onPendingChange]);

  function handleConfirmGenerate() {
    setShowConfirm(false);
    startTransition(() => {
      const fd = new FormData();
      fd.append("month", String(month));
      fd.append("year", String(year));
      formAction(fd);
    });
  }

  return (
    <>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setShowConfirm(true);
        }}
        className="flex flex-col sm:flex-row sm:items-center gap-3"
      >
        <input name="month" type="hidden" value={month} />
        <input name="year" type="hidden" value={year} />

        <Button
          disabled={isPending || disabled}
          type="button"
          onClick={() => setShowConfirm(true)}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2"
        >
          {isPending ? (
            <>
              <span className="size-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
              <span>Generating {shortMonth} {year}…</span>
            </>
          ) : (
            `Generate Invoices for ${shortMonth} ${year}`
          )}
        </Button>

        <span className="inline-flex items-center gap-1.5 text-xs text-gray-500 font-medium">
          <svg className="size-3.5 text-gray-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span>Invoices can be generated at the end of the month</span>
        </span>

        {disabledReason ? (
          <span className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 font-medium">
            {disabledReason}
          </span>
        ) : null}

        {state.error ? (
          <p className="text-xs font-semibold text-rose-600 sm:text-sm">{state.error}</p>
        ) : null}
        {state.data?.message ? (
          <p className="text-xs font-semibold text-emerald-700 sm:text-sm">{state.data.message}</p>
        ) : null}
      </form>

      <ConfirmDialog
        confirmLabel={isPending ? "Generating…" : "Yes, Generate Invoices"}
        description={`This will generate finalized monthly invoices for all customers and suppliers for ${shortMonth} ${year}.`}
        isOpen={showConfirm}
        isPending={isPending}
        onClose={() => setShowConfirm(false)}
        onConfirm={handleConfirmGenerate}
        title={`Generate Invoices for ${shortMonth} ${year}`}
        variant="default"
      >
        <div className="rounded-xl border border-amber-200 bg-amber-50/90 p-3.5 text-xs text-amber-900 mt-3 shadow-xs">
          <p className="font-bold flex items-center gap-1.5 text-amber-950">
            <svg className="size-4 shrink-0 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            Daily records cannot be modified after generation
          </p>
          <p className="mt-1 leading-relaxed text-amber-800">
            Once generated, deliveries and purchases for {shortMonth} {year} will be permanently locked against further changes. Please confirm that all daily deliveries and purchases are final.
          </p>
        </div>
      </ConfirmDialog>
    </>
  );
}
