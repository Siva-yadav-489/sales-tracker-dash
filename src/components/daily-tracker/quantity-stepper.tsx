"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

const DEFAULT_STEP = 0.5;
const MIN_STEP_QUANTITY = 0.5;

function parseNumericValue(raw: string): number {
  const cleaned = raw.replace(/,/g, "").trim();
  if (!cleaned) return Number.NaN;
  return Number(cleaned);
}

function formatStepperValue(num: number): string {
  const rounded = Math.round(num * 1000) / 1000;
  const fixed3 = rounded.toFixed(3);
  return fixed3.endsWith("0") ? rounded.toFixed(2) : fixed3;
}

type QuantityStepperProps = {
  ariaLabel: string;
  defaultValue: string;
  disabled?: boolean;
  name?: string;
  step?: number;
};

export function QuantityStepper({
  ariaLabel,
  defaultValue,
  disabled = false,
  name = "quantity",
  step = DEFAULT_STEP,
}: QuantityStepperProps) {
  const [prevDefault, setPrevDefault] = useState(defaultValue);
  const [value, setValue] = useState(defaultValue);

  if (defaultValue !== prevDefault) {
    setPrevDefault(defaultValue);
    setValue(defaultValue);
  }

  const parsed = parseNumericValue(value);
  const canDecrement = Number.isFinite(parsed) && parsed > MIN_STEP_QUANTITY;

  function handleStep(delta: number) {
    if (disabled) return;
    const base = Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
    const rawNext = base + delta;
    const next =
      delta < 0
        ? Math.max(MIN_STEP_QUANTITY, rawNext)
        : Math.max(MIN_STEP_QUANTITY, rawNext);
    setValue(formatStepperValue(next));
  }

  return (
    <div
      className={cn(
        "flex h-10 w-full items-stretch overflow-hidden rounded-xl border border-gray-200 bg-white transition-all focus-within:border-brand-primary focus-within:ring-2 focus-within:ring-brand-primary/15",
        disabled && "bg-gray-50 opacity-50",
      )}
    >
      <button
        aria-label={`Decrease ${ariaLabel} by ${step}`}
        className="flex h-full w-10 shrink-0 cursor-pointer select-none items-center justify-center border-r border-gray-200 bg-gray-50/70 text-sm font-bold text-gray-700 transition-colors hover:bg-gray-100 active:bg-gray-200 disabled:cursor-not-allowed disabled:opacity-40 md:w-7"
        disabled={disabled || !canDecrement}
        onClick={() => handleStep(-step)}
        type="button"
      >
        −
      </button>
      <input
        aria-label={ariaLabel}
        className="h-full w-full min-w-0 flex-1 bg-transparent px-1 text-center text-sm font-semibold tabular-nums text-gray-900 outline-none placeholder:text-gray-400 disabled:cursor-not-allowed"
        disabled={disabled}
        inputMode="decimal"
        name={name}
        onChange={(e) => setValue(e.target.value)}
        value={value}
      />
      <button
        aria-label={`Increase ${ariaLabel} by ${step}`}
        className="flex h-full w-10 shrink-0 cursor-pointer select-none items-center justify-center border-l border-gray-200 bg-gray-50/70 text-sm font-bold text-gray-700 transition-colors hover:bg-gray-100 active:bg-gray-200 disabled:cursor-not-allowed disabled:opacity-40 md:w-7"
        disabled={disabled}
        onClick={() => handleStep(step)}
        type="button"
      >
        +
      </button>
    </div>
  );
}
