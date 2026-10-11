"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

export function EntityStatusButton({
  action,
  entityType,
  entityName,
  nextStatus,
}: {
  action: () => Promise<void>;
  entityType: "customer" | "supplier";
  entityName: string;
  nextStatus: "ACTIVE" | "INACTIVE";
}) {
  const [isPending, startTransition] = useTransition();
  const [showConfirm, setShowConfirm] = useState(false);

  function handleExecute() {
    startTransition(async () => {
      try {
        await action();
        setShowConfirm(false);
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
          onClick={() => setShowConfirm(true)}
          type="button"
          variant="destructive"
        >
          {isPending ? "Deactivating…" : "Deactivate"}
        </Button>
        <ConfirmDialog
          confirmLabel="Yes, deactivate"
          description={`Are you sure you want to deactivate ${entityName}? Daily records and deliveries will no longer be scheduled for them.`}
          isOpen={showConfirm}
          isPending={isPending}
          onClose={() => setShowConfirm(false)}
          onConfirm={handleExecute}
          title={`Deactivate ${entityType}`}
          variant="destructive"
        />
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
