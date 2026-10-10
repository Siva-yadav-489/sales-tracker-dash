import type { InputHTMLAttributes } from "react";

import { cn } from "@/lib/utils";

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "flex h-10 w-full min-w-0 rounded-md border border-[#b9cce3] bg-[#fbfdff] px-3 py-1 text-sm text-[#24211d] outline-none placeholder:text-zinc-400 focus:border-[#6d93bf] focus:ring-2 focus:ring-[#cfe0f5] disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}
