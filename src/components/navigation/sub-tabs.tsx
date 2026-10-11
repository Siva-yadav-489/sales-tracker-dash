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
      className={`grid gap-1 rounded-lg border border-[#cbdcf0] bg-[#fbfdff] p-1 ${items.length === 2 ? "grid-cols-2" : "grid-cols-3"}`}
      role="tablist"
    >
      {items.map((item) => {
        const isActive = activeId === item.id;
        const isLoadingThis = isPending && targetTab === item.id;

        return (
          <button
            aria-selected={isActive}
            className={cn(
              "flex items-center justify-center gap-1.5 rounded-md px-2 py-2 text-center text-xs font-medium transition-all sm:text-sm cursor-pointer disabled:cursor-not-allowed",
              isActive
                ? "bg-[#2f5d8a] text-white shadow-xs"
                : "text-[#4d6176] hover:bg-[#e1eefb] hover:text-[#24211d]",
              isLoadingThis && "opacity-90",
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
                className="size-3 animate-spin rounded-full border-2 border-white border-t-transparent"
              />
            )}
          </button>
        );
      })}
    </div>
  );
}
