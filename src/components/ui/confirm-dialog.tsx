"use client";

import { useState, useTransition, type ReactNode } from "react";
import { Button } from "@/components/ui/button";

type ConfirmDialogProps = {
  isOpen: boolean;
  title: string;
  description: string;
  children?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "destructive" | "default";
  isPending?: boolean;
  onConfirm: () => void | Promise<void>;
  onClose: () => void;
};

export function ConfirmDialog({
  isOpen,
  title,
  description,
  children,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  variant = "destructive",
  isPending = false,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  if (!isOpen) return null;

  return (
    <div
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
    >
      <div
        className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="text-lg font-semibold text-[#24211d]">{title}</h3>
        <p className="mt-2 text-sm text-[#566474]">{description}</p>
        {children && <div className="mt-4">{children}</div>}
        <div className="mt-6 flex justify-end gap-2">
          <Button
            disabled={isPending}
            onClick={onClose}
            type="button"
            variant="outline"
          >
            {cancelLabel}
          </Button>
          <Button
            disabled={isPending}
            onClick={onConfirm}
            type="button"
            variant={variant}
          >
            {isPending ? "Processing…" : confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}

export function ConfirmButton({
  children,
  title,
  description,
  confirmLabel,
  cancelLabel,
  variant = "destructive",
  className,
  onConfirm,
  disabled,
}: {
  children: ReactNode;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "destructive" | "default" | "outline" | "secondary";
  className?: string;
  onConfirm: () => Promise<void> | void;
  disabled?: boolean;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handleConfirm = () => {
    startTransition(async () => {
      try {
        await onConfirm();
        setIsOpen(false);
      } catch (err) {
        console.error("Action error:", err);
      }
    });
  };

  return (
    <>
      <Button
        className={className}
        disabled={disabled || isPending}
        onClick={() => setIsOpen(true)}
        type="button"
        variant={variant}
      >
        {isPending ? "Processing…" : children}
      </Button>
      <ConfirmDialog
        confirmLabel={confirmLabel}
        cancelLabel={cancelLabel}
        description={description}
        isOpen={isOpen}
        isPending={isPending}
        onClose={() => setIsOpen(false)}
        onConfirm={handleConfirm}
        title={title}
        variant={variant === "destructive" ? "destructive" : "default"}
      />
    </>
  );
}
