"use client";

import { useActionState, useState, useTransition } from "react";

import {
  undoCustomerDeliveryAction,
  upsertCustomerDeliveryAction,
  type DeliveryFormState,
} from "@/app/daily-tracker/actions";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { formatDecimal } from "@/lib/format";

const initialState: DeliveryFormState = {};

type CustomerDeliveryRowProps = {
  customerId: string;
  customerName: string;
  date: string;
  defaultQuantity: string;
  deliveryQuantity: string | null;
  deliveryStatus: "DELIVERED" | "SKIPPED" | "CANCELLED" | null;
};

export function CustomerDeliveryRow({
  customerId,
  customerName,
  date,
  defaultQuantity,
  deliveryQuantity,
  deliveryStatus,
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

  function handleUndo() {
    setUndoError(null);
    startUndoTransition(async () => {
      const result = await undoCustomerDeliveryAction({
        customerId,
        deliveryDate: date,
      });
      if (result.error) {
        setUndoError(result.error);
      } else {
        setShowUndoConfirm(false);
        setMenuOpen(false);
      }
    });
  }

  return (
    <form
      action={formAction}
      className="grid gap-2 border-t border-[#d7e4f3] px-3 py-3 sm:px-4 sm:py-4 md:grid-cols-[minmax(8rem,1fr)_minmax(6rem,8rem)_auto] md:items-center"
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
      <div>
        <div className="min-w-0">
          <p className="font-medium break-words">{customerName}</p>
          {state.error ? (
            <p className="text-xs text-red-600">{state.error}</p>
          ) : null}
          {undoError ? (
            <p className="text-xs text-red-600">{undoError}</p>
          ) : null}
        </div>
        <Input
          aria-label={`${customerName} quantity`}
          defaultValue={formatDecimal(currentQuantity ?? defaultQuantity)}
          disabled={deliveryStatus !== null || isPending || isUndoing}
          inputMode="decimal"
          name="quantity"
        />
      </div>
      <div className="flex items-center gap-2">
        {deliveryStatus === "DELIVERED" ? (
          <div className="flex flex-1 items-center gap-2">
            <span className="flex-1 rounded-md bg-emerald-100 px-3 py-2 text-center text-xs font-semibold text-emerald-950 sm:text-sm">
              Delivered ({formatDecimal(deliveryQuantity ?? defaultQuantity)} L)
            </span>
            <div className="relative">
              <button
                aria-label="Options"
                className="flex size-9 items-center justify-center rounded-md border border-[#cbdcf0] bg-[#fbfdff] text-zinc-600 transition-colors hover:bg-[#e1eefb] hover:text-zinc-950 cursor-pointer disabled:cursor-not-allowed"
                disabled={isUndoing}
                onClick={() => setMenuOpen((prev) => !prev)}
                type="button"
              >
                <svg className="size-4" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z" />
                </svg>
              </button>
              {menuOpen && (
                <div className="absolute right-0 z-20 mt-1 w-32 origin-top-right rounded-md border border-[#cbdcf0] bg-white py-1 shadow-lg animate-in fade-in">
                  <button
                    className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-medium text-amber-900 transition-colors hover:bg-amber-50 cursor-pointer"
                    onClick={() => {
                      setMenuOpen(false);
                      setShowUndoConfirm(true);
                    }}
                    type="button"
                  >
                    <svg
                      className="size-3.5 text-amber-700"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        d="M3 10h10a5 5 0 015 5v2M3 10l6 6m-6-6l6-6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                      />
                    </svg>
                    Undo status
                  </button>
                </div>
              )}
            </div>
          </div>
        ) : null}

        {deliveryStatus === "SKIPPED" ? (
          <div className="flex flex-1 items-center gap-2">
            <span className="flex-1 rounded-md bg-rose-100 px-3 py-2 text-center text-xs font-semibold text-rose-950 sm:text-sm">
              Skipped
            </span>
            <div className="relative">
              <button
                aria-label="Options"
                className="flex size-9 items-center justify-center rounded-md border border-[#cbdcf0] bg-[#fbfdff] text-zinc-600 transition-colors hover:bg-[#e1eefb] hover:text-zinc-950 cursor-pointer disabled:cursor-not-allowed"
                disabled={isUndoing}
                onClick={() => setMenuOpen((prev) => !prev)}
                type="button"
              >
                <svg className="size-4" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z" />
                </svg>
              </button>
              {menuOpen && (
                <div className="absolute right-0 z-20 mt-1 w-32 origin-top-right rounded-md border border-[#cbdcf0] bg-white py-1 shadow-lg animate-in fade-in">
                  <button
                    className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-medium text-amber-900 transition-colors hover:bg-amber-50 cursor-pointer"
                    onClick={() => {
                      setMenuOpen(false);
                      setShowUndoConfirm(true);
                    }}
                    type="button"
                  >
                    <svg
                      className="size-3.5 text-amber-700"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        d="M3 10h10a5 5 0 015 5v2M3 10l6 6m-6-6l6-6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                      />
                    </svg>
                    Undo status
                  </button>
                </div>
              )}
            </div>
          </div>
        ) : null}

        {deliveryStatus === null ? (
          <div className="grid w-full grid-cols-2 gap-2 md:flex md:w-auto">
            <Button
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
        confirmLabel="Yes, undo"
        description={`Are you sure you want to undo the status for ${customerName}? This will reset today's record to its initial state so you can update it again.`}
        isOpen={showUndoConfirm}
        isPending={isUndoing}
        onClose={() => setShowUndoConfirm(false)}
        onConfirm={handleUndo}
        title="Undo delivery status"
        variant="default"
      />
    </form>
  );
}
