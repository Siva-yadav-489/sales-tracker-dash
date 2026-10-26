"use client";

import { useTransition, useState } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";

export function SubTabs({
  items,
  current,
}: {
  items: { id: string; label: string; href: string }[];
  current: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [targetTab, setTargetTab] = useState<string | null>(null);

  function handleSelect(item: { id: string; href: string }) {
    if (item.id === current) return;
    setTargetTab(item.id);
    startTransition(() => {
      router.push(item.href);
    });
  }

  const activeId = isPending && targetTab ? targetTab : current;

  return (
    <div
      className={cn(
        "grid gap-1 rounded-xl border border-gray-200 bg-gray-100/80 p-1",
        items.length === 2 ? "grid-cols-2" : "grid-cols-3"
      )}
      role="tablist"
    >
      {items.map((item) => {
        const isActive = activeId === item.id;
        const isLoadingThis = isPending && targetTab === item.id;

        return (
          <button
            aria-selected={isActive}
            className={cn(
              "flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-center text-xs sm:text-sm font-semibold transition-all duration-150 cursor-pointer disabled:cursor-not-allowed",
              isActive
                ? "bg-white text-gray-900 shadow-sm"
                : "text-gray-600 hover:text-gray-900 hover:bg-white/50",
              isLoadingThis && "opacity-90"
            )}
            disabled={isPending && activeId === item.id}
            key={item.id}
            onClick={() => handleSelect(item)}
            role="tab"
            type="button"
          >
            <span>{item.label}</span>
            {isLoadingThis && (
              <span
                aria-hidden="true"
                className="size-3.5 animate-spin rounded-full border-2 border-[#1C693C] border-t-transparent"
              />
            )}
          </button>
        );
      })}
    </div>
  );
}
