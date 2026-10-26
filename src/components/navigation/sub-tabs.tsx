"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";

export function SubTabs({
  items,
  current,
  onChange,
}: {
  items: { id: string; label: string; href?: string }[];
  current: string;
  onChange?: (id: string) => void;
}) {
  const router = useRouter();
  const [, startTransition] = useTransition();

  function handleSelect(item: { id: string; href?: string }) {
    if (item.id === current) return;
    if (onChange) {
      onChange(item.id);
      if (item.href) {
        window.history.replaceState(null, "", item.href);
      }
      return;
    }
    if (item.href) {
      startTransition(() => {
        router.push(item.href!);
      });
    }
  }

  return (
    <div
      className={cn(
        "grid gap-1 rounded-xl border border-gray-200 bg-gray-100/80 p-1",
        items.length === 2 ? "grid-cols-2" : "grid-cols-3"
      )}
      role="tablist"
    >
      {items.map((item) => {
        const isActive = current === item.id;

        return (
          <button
            aria-selected={isActive}
            className={cn(
              "flex items-center justify-center rounded-lg px-3 py-2 text-center text-xs sm:text-sm font-semibold transition-all duration-150 cursor-pointer select-none",
              isActive
                ? "bg-white text-gray-900 shadow-sm"
                : "text-gray-600 hover:text-gray-900 hover:bg-white/50"
            )}
            key={item.id}
            onClick={() => handleSelect(item)}
            role="tab"
            type="button"
          >
            <span>{item.label}</span>
          </button>
        );
      })}
    </div>
  );
}
