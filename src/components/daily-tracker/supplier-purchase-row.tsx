"use client";

import { useActionState, useState, useTransition } from "react";

import {
  undoSupplierPurchaseAction,
  upsertSupplierPurchaseAction,
  type PurchaseFormState,
} from "@/app/daily-tracker/supplier-actions";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { formatDecimal } from "@/lib/format";

const initialState: PurchaseFormState = {};

type Props = {
  supplierId: string;
  supplierName: string;
  date: string;
  milkType: "COW" | "BUFFALO";
  defaultQuantity: string;
  purchaseQuantity: string | null;
  purchaseStatus: "PURCHASED" | "SKIPPED" | "CANCELLED" | null;
};

export function SupplierPurchaseRow({
  supplierId,
  supplierName,
  date,
  milkType,
  defaultQuantity,
  purchaseQuantity,
  purchaseStatus,
}: Props) {
  const [state, formAction, isPending] = useActionState(upsertSupplierPurchaseAction, initialState);
  const [submittingAction, setSubmittingAction] = useState<"PURCHASED" | "SKIPPED" | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [showUndoConfirm, setShowUndoConfirm] = useState(false);
  const [isUndoing, startUndoTransition] = useTransition();
  const [undoError, setUndoError] = useState<string | null>(null);


  const quantity = purchaseStatus === "PURCHASED" ? purchaseQuantity : defaultQuantity;

  function handleUndo() {
    setUndoError(null);
    startUndoTransition(async () => {
      const result = await undoSupplierPurchaseAction({ supplierId, purchaseDate: date, milkType });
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
        const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
        if (submitter?.value === "SKIPPED") {
          setSubmittingAction("SKIPPED");
        } else if (submitter?.value === "PURCHASED") {
          setSubmittingAction("PURCHASED");
        }
      }}
    >
      <input name="supplierId" type="hidden" value={supplierId} />
      <input name="purchaseDate" type="hidden" value={date} />
      <input name="milkType" type="hidden" value={milkType} />
      <div className="min-w-0">
        <p className="font-medium break-words">
          {supplierName}{" "}
          <span className="text-xs font-normal text-zinc-500">
            {milkType === "COW" ? "Cow" : "Buffalo"}
          </span>
        </p>
        {state.error ? <p className="text-xs text-red-600">{state.error}</p> : null}
        {undoError ? <p className="text-xs text-red-600">{undoError}</p> : null}
      </div>
      <Input
        aria-label={`${supplierName} ${milkType} quantity`}
        defaultValue={formatDecimal(quantity ?? defaultQuantity)}
        disabled={purchaseStatus !== null || isPending || isUndoing}
        inputMode="decimal"
        name="quantity"
      />
      <div className="flex items-center gap-2">
        {purchaseStatus === "PURCHASED" ? (
          <div className="flex flex-1 items-center gap-2">
            <span className="flex-1 rounded-md bg-emerald-100 px-3 py-2 text-center text-xs font-semibold text-emerald-950 sm:text-sm">
              Purchased ({formatDecimal(purchaseQuantity ?? defaultQuantity)} L)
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
                    <svg className="size-3.5 text-amber-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path d="M3 10h10a5 5 0 015 5v2M3 10l6 6m-6-6l6-6" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
                    </svg>
                    Undo status
                  </button>
                </div>
              )}
            </div>
          </div>
        ) : null}

        {purchaseStatus === "SKIPPED" ? (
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
                    <svg className="size-3.5 text-amber-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path d="M3 10h10a5 5 0 015 5v2M3 10l6 6m-6-6l6-6" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
                    </svg>
                    Undo status
                  </button>
                </div>
              )}
            </div>
          </div>
        ) : null}

        {purchaseStatus === null ? (
          <div className="grid w-full grid-cols-2 gap-2 md:flex md:w-auto">
            <Button
              disabled={isPending || isUndoing}
              name="status"
              onClick={() => setSubmittingAction("PURCHASED")}
              type="submit"
              value="PURCHASED"
            >
              {isPending && submittingAction === "PURCHASED" ? "Saving…" : "Purchased"}
            </Button>
            <Button
              disabled={isPending || isUndoing}
              name="status"
              onClick={() => setSubmittingAction("SKIPPED")}
              type="submit"
              value="SKIPPED"
              variant="outline"
            >
              {isPending && submittingAction === "SKIPPED" ? "Skipping…" : "Skip"}
            </Button>
          </div>
        ) : null}
      </div>

      <ConfirmDialog
        confirmLabel="Yes, undo"
        description={`Are you sure you want to undo the status for ${supplierName} (${milkType === "COW" ? "Cow" : "Buffalo"})? This will reset today's record to its initial state so you can update it again.`}
        isOpen={showUndoConfirm}
        isPending={isUndoing}
        onClose={() => setShowUndoConfirm(false)}
        onConfirm={handleUndo}
        title="Undo purchase status"
        variant="default"
      />
    </form>
  );
}
