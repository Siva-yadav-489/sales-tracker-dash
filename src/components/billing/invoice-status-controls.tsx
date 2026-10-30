"use client";

import { useState, useTransition } from "react";
import { updateInvoiceStatusAction } from "@/app/billing/actions";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

export function InvoiceStatusControls({
  kind,
  invoiceId,
  status,
  initialPaymentType = "CASH",
}: {
  kind: "customer" | "supplier";
  invoiceId: string;
  status: "DRAFT" | "ISSUED" | "PAID" | "OVERDUE" | "CANCELLED";
  initialPaymentType?: "CASH" | "UPI" | null;
}) {
  const [isPending, startTransition] = useTransition();
  const [pendingAction, setPendingAction] = useState<string | null>(null);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedPaymentType, setSelectedPaymentType] = useState<"CASH" | "UPI">(
    initialPaymentType === "UPI" ? "UPI" : "CASH"
  );

  function executeStatusChange(
    newStatus: "ISSUED" | "PAID" | "CANCELLED",
    label: string,
    paymentType?: "CASH" | "UPI"
  ) {
    setPendingAction(label);
    startTransition(async () => {
      try {
        await updateInvoiceStatusAction(kind, invoiceId, newStatus, paymentType);
        setShowCancelConfirm(false);
        setShowPaymentModal(false);
      } catch (err) {
        console.error("Failed to update invoice status:", err);
      } finally {
        setPendingAction(null);
      }
    });
  }

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {status === "DRAFT" ? (
          <Button
            disabled={isPending}
            onClick={() => executeStatusChange("ISSUED", "issue")}
            type="button"
          >
            {isPending && pendingAction === "issue" ? "Issuing…" : "Issue invoice"}
          </Button>
        ) : null}

        {status !== "PAID" && status !== "CANCELLED" ? (
          <Button
            disabled={isPending}
            onClick={() => setShowPaymentModal(true)}
            type="button"
            variant="secondary"
          >
            {isPending && pendingAction === "paid" ? "Marking paid…" : "Mark paid"}
          </Button>
        ) : null}

        {status !== "PAID" && status !== "CANCELLED" ? (
          <>
            <Button
              disabled={isPending}
              onClick={() => setShowCancelConfirm(true)}
              type="button"
              variant="destructive"
            >
              {isPending && pendingAction === "cancel" ? "Cancelling…" : "Cancel invoice"}
            </Button>
            <ConfirmDialog
              confirmLabel="Yes, cancel invoice"
              description="Are you sure you want to cancel this invoice? This will mark the invoice as cancelled."
              isOpen={showCancelConfirm}
              isPending={isPending}
              onClose={() => setShowCancelConfirm(false)}
              onConfirm={() => executeStatusChange("CANCELLED", "cancel")}
              title="Cancel invoice"
              variant="destructive"
            />
          </>
        ) : null}
      </div>

      {/* Payment Type Selection Modal */}
      {showPaymentModal ? (
        <div
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          onClick={() => !isPending && setShowPaymentModal(false)}
          role="dialog"
        >
          <div
            className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-bold text-gray-900">Mark as Paid</h3>
            <p className="mt-1 text-xs text-gray-500">
              Select the payment method used for this {kind === "customer" ? "customer" : "supplier"} invoice.
            </p>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setSelectedPaymentType("CASH")}
                className={`flex flex-col items-start p-4 rounded-xl border text-left cursor-pointer transition-all ${
                  selectedPaymentType === "CASH"
                    ? "border-brand-primary bg-emerald-50/50 ring-2 ring-brand-primary/20"
                    : "border-gray-200 hover:border-gray-300 bg-white"
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <span className="font-bold text-sm text-gray-900">Cash</span>
                  <div
                    className={`size-4 rounded-full border flex items-center justify-center ${
                      selectedPaymentType === "CASH"
                        ? "border-brand-primary bg-brand-primary"
                        : "border-gray-300"
                    }`}
                  >
                    {selectedPaymentType === "CASH" && (
                      <div className="size-1.5 rounded-full bg-white" />
                    )}
                  </div>
                </div>
                <span className="text-[11px] text-gray-500 mt-1">Physical cash hand-off</span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedPaymentType("UPI")}
                className={`flex flex-col items-start p-4 rounded-xl border text-left cursor-pointer transition-all ${
                  selectedPaymentType === "UPI"
                    ? "border-brand-primary bg-emerald-50/50 ring-2 ring-brand-primary/20"
                    : "border-gray-200 hover:border-gray-300 bg-white"
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <span className="font-bold text-sm text-gray-900">UPI</span>
                  <div
                    className={`size-4 rounded-full border flex items-center justify-center ${
                      selectedPaymentType === "UPI"
                        ? "border-brand-primary bg-brand-primary"
                        : "border-gray-300"
                    }`}
                  >
                    {selectedPaymentType === "UPI" && (
                      <div className="size-1.5 rounded-full bg-white" />
                    )}
                  </div>
                </div>
                <span className="text-[11px] text-gray-500 mt-1">GPay, PhonePe, QR, etc.</span>
              </button>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <Button
                disabled={isPending}
                onClick={() => setShowPaymentModal(false)}
                type="button"
                variant="outline"
              >
                Cancel
              </Button>
              <Button
                disabled={isPending}
                onClick={() => executeStatusChange("PAID", "paid", selectedPaymentType)}
                type="button"
                className="bg-brand-primary hover:bg-brand-primary-hover text-white"
              >
                {isPending ? "Saving…" : "Confirm & Mark Paid"}
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
