import type { InputHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "flex h-10 w-full min-w-0 max-w-full rounded-xl border border-gray-200 bg-white px-3.5 py-1 text-sm text-gray-900 outline-none placeholder:text-gray-400 focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/15 transition-all disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      {...props}
    />
  );
}
