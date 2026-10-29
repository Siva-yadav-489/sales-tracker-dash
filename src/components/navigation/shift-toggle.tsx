"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useOptimistic, useTransition } from "react";

export type ShiftFilter = "ALL" | "MORNING" | "EVENING";

export function ShiftToggle({
  current = "ALL",
  paramName = "shift",
  showAll = true,
  onChange,
}: {
  current?: ShiftFilter;
  paramName?: string;
  showAll?: boolean;
  onChange?: (shift: ShiftFilter) => void;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const [, startTransition] = useTransition();

  const normalizedCurrent = current.toUpperCase() as ShiftFilter;
  const [optimisticCurrent, setOptimisticCurrent] = useOptimistic(
    normalizedCurrent,
    (_, next: ShiftFilter) => next,
  );

  function buildHref(value: ShiftFilter) {
    const params = new URLSearchParams(searchParams.toString());
    if (value === "ALL") {
      params.delete(paramName);
    } else {
      params.set(paramName, value.toLowerCase());
    }
    // Reset page to 1 when changing filters in directory tables
    if (params.has("page")) {
      params.delete("page");
    }
    const qs = params.toString();
    return `${pathname}${qs ? `?${qs}` : ""}`;
  }

  function handleSelect(value: ShiftFilter) {
    if (value === optimisticCurrent) return;
    if (onChange) {
      onChange(value);
      window.history.replaceState(null, "", buildHref(value));
      return;
    }
    startTransition(() => {
      setOptimisticCurrent(value);
      router.push(buildHref(value));
    });
  }

  const options: { id: ShiftFilter; label: string; icon?: React.ReactNode }[] = [
    ...(showAll ? [{ id: "ALL" as ShiftFilter, label: "All" }] : []),
    {
      id: "MORNING" as ShiftFilter,
      label: "Morning",
      icon: (
        <svg
          className="size-3.5 text-amber-500 shrink-0"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="2"
          viewBox="0 0 24 24"
        >
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41m14.14-14.14l-1.41 1.41" />
        </svg>
      ),
    },
    {
      id: "EVENING" as ShiftFilter,
      label: "Evening",
      icon: (
        <svg
          className="size-3.5 text-indigo-500 shrink-0"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="2"
          viewBox="0 0 24 24"
        >
          <path d="M12 3a6 6 0 0 0 9 9 9 0 1 1-9-9Z" />
        </svg>
      ),
    },
  ];

  return (
    <div className="inline-flex items-center rounded-xl border border-gray-200 bg-white p-1 shadow-xs self-start sm:self-auto select-none">
      {options.map((opt) => {
        const isActive = optimisticCurrent === opt.id;
        const className = `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs transition-all cursor-pointer ${
          isActive
            ? "bg-blue-50 text-blue-700 font-bold shadow-xs"
            : "text-gray-500 hover:text-gray-900 hover:bg-gray-50 font-medium"
        }`;

        return (
          <button
            className={className}
            key={opt.id}
            onClick={() => handleSelect(opt.id)}
            type="button"
          >
            {opt.icon}
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
