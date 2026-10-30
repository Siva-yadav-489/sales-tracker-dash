import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "default" | "outline" | "destructive" | "secondary";
};

const variants = {
  default: "bg-brand-primary text-white hover:bg-brand-primary-hover shadow-sm active:scale-[0.98]",
  outline: "border border-gray-200 bg-white text-gray-800 hover:bg-gray-50 shadow-sm active:scale-[0.98]",
  destructive: "bg-rose-600 text-white hover:bg-rose-700 shadow-sm active:scale-[0.98]",
  secondary: "bg-brand-primary-soft text-brand-primary hover:bg-emerald-100 border border-emerald-200/60 active:scale-[0.98]",
};

export function Button({ className, variant = "default", type = "button", ...props }: ButtonProps) {
  return (
    <button
      className={cn(
        "inline-flex h-10 items-center justify-center rounded-xl px-4 text-sm font-semibold transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary disabled:cursor-not-allowed disabled:opacity-50",
        variants[variant],
        className
      )}
      type={type}
      {...props}
    />
  );
}
