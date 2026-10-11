"use client";

import { useState, useTransition } from "react";
import { updateInvoiceStatusAction } from "@/app/billing/actions";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

export function InvoiceStatusControls({
  kind,
  invoiceId,
  status,
}: {
  kind: "customer" | "supplier";
  invoiceId: string;
  status: "DRAFT" | "ISSUED" | "PAID" | "OVERDUE" | "CANCELLED";
}) {
  const [isPending, startTransition] = useTransition();
  const [pendingAction, setPendingAction] = useState<string | null>(null);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);

  function executeStatusChange(newStatus: "ISSUED" | "PAID" | "CANCELLED", label: string) {
    setPendingAction(label);
    startTransition(async () => {
      try {
        await updateInvoiceStatusAction(kind, invoiceId, newStatus);
        setShowCancelConfirm(false);
      } catch (err) {
        console.error("Failed to update invoice status:", err);
      } finally {
        setPendingAction(null);
      }
    });
  }

  return (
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
          onClick={() => executeStatusChange("PAID", "paid")}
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
  );
}
