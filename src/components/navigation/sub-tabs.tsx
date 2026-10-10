import Link from "next/link";

import { cn } from "@/lib/utils";

export function SubTabs({
  items,
  current,
}: {
  items: { id: string; label: string; href: string }[];
  current: string;
}) {
  return (
    <div className={`grid gap-1 rounded-lg border border-[#cbdcf0] bg-[#fbfdff] p-1 ${items.length === 2 ? "grid-cols-2" : "grid-cols-3"}`}>
      {items.map((item) => (
        <Link
          className={cn(
            "rounded-md px-2 py-2 text-center text-xs font-medium sm:text-sm",
            current === item.id ? "bg-[#2f5d8a] text-white" : "text-[#4d6176]",
          )}
          href={item.href}
          key={item.id}
        >
          {item.label}
        </Link>
      ))}
    </div>
  );
}
