"use client";

import { useActionState, useState, useTransition } from "react";
import {
  undoCustomerDeliveryAction,
  upsertCustomerDeliveryAction,
} from "@/actions/daily-tracker/daily-tracker.service";
import type { DeliveryFormState } from "@/actions/daily-tracker/daily-tracker.types";
import { QuantityStepper } from "@/components/daily-tracker/quantity-stepper";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { formatDecimal } from "@/lib/format";

const initialState: DeliveryFormState = { success: false };

type CustomerDeliveryRowProps = {
  customerId: string;
  customerName: string;
  date: string;
  defaultQuantity: string;
  deliveryQuantity: string | null;
  deliveryStatus: "DELIVERED" | "SKIPPED" | "CANCELLED" | null;
  milkType?: "COW" | "BUFFALO" | string | null;
  isLastRow?: boolean;
};

export function CustomerDeliveryRow({
  customerId,
  customerName,
  date,
  defaultQuantity,
  deliveryQuantity,
  deliveryStatus,
  milkType,
  isLastRow,
}: CustomerDeliveryRowProps) {
  const [state, formAction, isPending] = useActionState(
    upsertCustomerDeliveryAction,
    initialState,
  );
  const [submittingAction, setSubmittingAction] = useState<
    "DELIVERED" | "SKIPPED" | null
  >(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [showUndoConfirm, setShowUndoConfirm] = useState(false);
  const [isUndoing, startUndoTransition] = useTransition();
  const [undoError, setUndoError] = useState<string | null>(null);

  const currentQuantity =
    deliveryStatus === "DELIVERED" ? deliveryQuantity : defaultQuantity;

  // Generate initials for avatar badge
  const initials = customerName
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  function handleUndo() {
    setUndoError(null);
    startUndoTransition(async () => {
      const result = await undoCustomerDeliveryAction({
        customerId,
        deliveryDate: date,
      });
      if (!result.success) {
        setUndoError(result.error ?? "Delivery could not be undone.");
      } else {
        setShowUndoConfirm(false);
        setMenuOpen(false);
      }
    });
  }

  return (
    <form
      action={formAction}
      className="grid gap-3 border-t border-gray-100 px-4 py-3 sm:px-5 sm:py-3.5 md:grid-cols-[1fr_130px_280px] md:gap-4 md:items-center hover:bg-gray-50/50 transition-colors"
      onSubmit={(e) => {
        const submitter = (e.nativeEvent as SubmitEvent)
          .submitter as HTMLButtonElement | null;
        if (submitter?.value === "SKIPPED") {
          setSubmittingAction("SKIPPED");
        } else if (submitter?.value === "DELIVERED") {
          setSubmittingAction("DELIVERED");
        }
      }}
    >
      <input name="customerId" type="hidden" value={customerId} />
      <input name="deliveryDate" type="hidden" value={date} />

      {/* Customer Info with Avatar Badge */}
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-10 h-10 rounded-full bg-emerald-100 text-brand-primary font-bold text-xs flex items-center justify-center shrink-0 border border-emerald-200">
          {initials}
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-gray-900 text-sm break-words">
            {customerName}
          </p>
          <p className="text-[11px] text-gray-500 font-medium">
            {milkType ? (
              <span className="font-semibold text-gray-700">
                {milkType === "BUFFALO" ? "Buffalo Milk" : "Cow Milk"} ·{" "}
              </span>
            ) : null}
            Default: {formatDecimal(defaultQuantity)} L
          </p>
          {state.error ? (
            <p className="text-xs text-rose-600 font-medium mt-0.5">
              {state.error}
            </p>
          ) : null}
          {undoError ? (
            <p className="text-xs text-rose-600 font-medium mt-0.5">
              {undoError}
            </p>
          ) : null}
        </div>
      </div>

      {/* Quantity Input */}
      <div className={deliveryStatus !== null ? "hidden md:block" : undefined}>
        {deliveryStatus === null ? (
          <QuantityStepper
            ariaLabel={`${customerName} quantity`}
            defaultValue={formatDecimal(currentQuantity ?? defaultQuantity)}
            disabled={isPending || isUndoing}
            name="quantity"
          />
        ) : null}
      </div>

      {/* Action Buttons */}
      <div className="flex items-center gap-2">
        {deliveryStatus === "DELIVERED" ? (
          <div className="flex flex-1 items-center gap-2">
            <span className="flex-1 rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-center text-xs font-bold text-emerald-800 sm:text-sm">
              Delivered ({formatDecimal(deliveryQuantity ?? defaultQuantity)} L)
            </span>
            <div className="relative">
              <button
                aria-label="Options"
                className="flex size-9 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 cursor-pointer disabled:cursor-not-allowed shadow-sm transition-colors"
                disabled={isUndoing}
                onClick={() => setMenuOpen((prev) => !prev)}
                type="button"
              >
                <svg className="size-4" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z" />
                </svg>
              </button>
              {menuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-20 cursor-default"
                    onClick={() => setMenuOpen(false)}
                    aria-hidden="true"
                  />
                  <div
                    className={`absolute right-0 z-30 w-36 rounded-xl border border-gray-200 bg-white py-1 shadow-lg ${
                      isLastRow
                        ? "bottom-full mb-1.5 origin-bottom-right"
                        : "top-full mt-1.5 origin-top-right"
                    }`}
                  >
                    <button
                      className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-semibold text-rose-700 hover:bg-rose-50 cursor-pointer"
                      onClick={() => {
                        setMenuOpen(false);
                        setShowUndoConfirm(true);
                      }}
                      type="button"
                    >
                      <svg
                        className="size-3.5 text-rose-600"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="2"
                          d="M3 10h10a5 5 0 015 5v2M3 10l6 6m-6-6l6-6"
                        />
                      </svg>
                      Undo status
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        ) : null}

        {deliveryStatus === "SKIPPED" ? (
          <div className="flex flex-1 items-center gap-2">
            <span className="flex-1 rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-center text-xs font-bold text-rose-800 sm:text-sm">
              Skipped
            </span>
            <div className="relative">
              <button
                aria-label="Options"
                className="flex size-9 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 cursor-pointer disabled:cursor-not-allowed shadow-sm transition-colors"
                disabled={isUndoing}
                onClick={() => setMenuOpen((prev) => !prev)}
                type="button"
              >
                <svg className="size-4" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z" />
                </svg>
              </button>
              {menuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-20 cursor-default"
                    onClick={() => setMenuOpen(false)}
                    aria-hidden="true"
                  />
                  <div
                    className={`absolute right-0 z-30 w-36 rounded-xl border border-gray-200 bg-white py-1 shadow-lg ${
                      isLastRow
                        ? "bottom-full mb-1.5 origin-bottom-right"
                        : "top-full mt-1.5 origin-top-right"
                    }`}
                  >
                    <button
                      className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-semibold text-rose-700 hover:bg-rose-50 cursor-pointer"
                      onClick={() => {
                        setMenuOpen(false);
                        setShowUndoConfirm(true);
                      }}
                      type="button"
                    >
                      <svg
                        className="size-3.5 text-rose-600"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="2"
                          d="M3 10h10a5 5 0 015 5v2M3 10l6 6m-6-6l6-6"
                        />
                      </svg>
                      Undo status
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        ) : null}

        {deliveryStatus === null ? (
          <div className="flex w-full items-center gap-2 sm:w-auto">
            <Button
              className="flex-1 rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-white shadow-sm font-semibold sm:flex-initial"
              disabled={isPending || isUndoing}
              name="status"
              onClick={() => setSubmittingAction("DELIVERED")}
              type="submit"
              value="DELIVERED"
            >
              {isPending && submittingAction === "DELIVERED"
                ? "Saving…"
                : "Delivered"}
            </Button>
            <Button
              className="flex-1 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 shadow-sm font-semibold sm:flex-initial"
              disabled={isPending || isUndoing}
              name="status"
              onClick={() => setSubmittingAction("SKIPPED")}
              type="submit"
              value="SKIPPED"
              variant="outline"
            >
              {isPending && submittingAction === "SKIPPED"
                ? "Skipping…"
                : "Skip"}
            </Button>
          </div>
        ) : null}
      </div>

      <ConfirmDialog
        confirmLabel="Undo delivery"
        description={`This will reset today's delivery record for ${customerName}. You can mark it as delivered or skipped again afterwards.`}
        isOpen={showUndoConfirm}
        isPending={isUndoing}
        onClose={() => setShowUndoConfirm(false)}
        onConfirm={handleUndo}
        title="Undo delivery status?"
        variant="destructive"
      />
    </form>
  );
}
