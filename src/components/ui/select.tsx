import type { SelectHTMLAttributes } from "react";

import { cn } from "@/lib/utils";

export function Select({ className, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={cn("flex h-10 w-full min-w-0 cursor-pointer rounded-md border border-[#b9cce3] bg-[#fbfdff] px-3 py-1 text-sm text-[#24211d] outline-none focus:border-[#6d93bf] focus:ring-2 focus:ring-[#cfe0f5] disabled:cursor-not-allowed disabled:opacity-50", className)} {...props} />;
}
