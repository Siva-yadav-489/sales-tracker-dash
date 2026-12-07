"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { ActionResponse } from "@/actions/types";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

export type EntityUnbilledSummary = {
  hasUnbilled: boolean;
  count: number;
  totalLitres: string;
  totalAmount: string;
  hasExistingInvoice: boolean;
  existingInvoiceId?: string;
};

export function EntityStatusButton({
  action,
  entityType,
  entityName,
  nextStatus,
  unbilledSummary,
}: {
  action: (options?: { generateInvoice?: boolean }) => Promise<ActionResponse<{ invoiceId?: string }>>;
  entityType: "customer" | "supplier";
  entityName: string;
  nextStatus: "ACTIVE" | "INACTIVE";
  unbilledSummary?: EntityUnbilledSummary | null;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [showConfirm, setShowConfirm] = useState(false);
  const [generateInvoice, setGenerateInvoice] = useState(true);

  function handleExecute() {
    startTransition(async () => {
      try {
        const result = await action({ generateInvoice: Boolean(unbilledSummary?.hasUnbilled && generateInvoice) });
        if (result.success) {
          setShowConfirm(false);
          if (result.data?.invoiceId) {
            router.push(`/billing/${entityType === "customer" ? "customers" : "suppliers"}/${result.data.invoiceId}`);
          }
        } else if (result.error) {
          console.error(`Failed to update ${entityType} status:`, result.error);
        }
      } catch (err) {
        console.error(`Failed to update ${entityType} status:`, err);
      }
    });
  }

  if (nextStatus === "INACTIVE") {
    return (
      <>
        <Button
          disabled={isPending}
          onClick={() => {
            setGenerateInvoice(Boolean(unbilledSummary?.hasUnbilled));
            setShowConfirm(true);
          }}
          type="button"
          variant="destructive"
        >
          {isPending ? "Deactivating…" : "Deactivate"}
        </Button>
        <ConfirmDialog
          confirmLabel={
            unbilledSummary?.hasUnbilled && generateInvoice
              ? "Deactivate & Generate Invoice"
              : "Yes, deactivate"
          }
          description={`Are you sure you want to deactivate ${entityName}? Daily records will no longer be scheduled for them.`}
          isOpen={showConfirm}
          isPending={isPending}
          onClose={() => setShowConfirm(false)}
          onConfirm={handleExecute}
          title={`Deactivate ${entityType}`}
          variant="destructive"
        >
          {unbilledSummary?.hasUnbilled ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-amber-900">
              <div className="flex items-center justify-between font-semibold">
                <span>
                  Unbilled this month ({unbilledSummary.count} {entityType === "customer" ? "deliveries" : "purchases"})
                </span>
                <span className="text-sm font-bold text-amber-950">₹{unbilledSummary.totalAmount}</span>
              </div>
              <p className="mt-1 text-amber-700">
                Total volume: <span className="font-medium text-amber-900">{unbilledSummary.totalLitres} L</span> delivered so far this month.
              </p>
              <label className="mt-3 flex cursor-pointer items-start gap-2.5 rounded-lg border border-amber-200/80 bg-white/95 p-2.5 font-medium text-gray-900 shadow-2xs transition-colors hover:bg-white">
                <input
                  type="checkbox"
                  checked={generateInvoice}
                  onChange={(e) => setGenerateInvoice(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-gray-300 text-brand-primary focus:ring-brand-primary"
                />
                <div className="flex flex-col">
                  <span className="text-xs font-semibold text-gray-900">
                    Generate settlement invoice now
                  </span>
                  <span className="text-[11px] font-normal text-gray-500">
                    Creates an invoice for this month up to today to settle accounts before leaving.
                  </span>
                </div>
              </label>
            </div>
          ) : unbilledSummary?.hasExistingInvoice ? (
            <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-3 text-xs text-blue-900">
              An invoice for this month has already been generated.
              {unbilledSummary.existingInvoiceId && (
                <Link
                  href={`/billing/${entityType === "customer" ? "customers" : "suppliers"}/${unbilledSummary.existingInvoiceId}`}
                  className="ml-1.5 font-semibold text-blue-700 underline hover:text-blue-900"
                >
                  View invoice →
                </Link>
              )}
            </div>
          ) : null}
        </ConfirmDialog>
      </>
    );
  }

  return (
    <Button
      disabled={isPending}
      onClick={() => handleExecute()}
      type="button"
      variant="secondary"
    >
      {isPending ? "Activating…" : "Activate"}
    </Button>
  );
}
