import type { ButtonHTMLAttributes } from "react";

import { cn } from "@/lib/utils";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "default" | "outline" | "destructive" | "secondary";
};

const variants = {
  default: "bg-[#2f5d8a] text-white hover:bg-[#254b70]",
  outline: "border border-[#b9cce3] bg-[#fbfdff] text-[#24211d] hover:bg-[#e1eefb]",
  destructive: "bg-red-700 text-white hover:bg-red-800",
  secondary: "bg-[#dceafb] text-[#24211d] hover:bg-[#c9dff7]",
};

export function Button({ className, variant = "default", type = "button", ...props }: ButtonProps) {
  return (
    <button
      className={cn(
        "inline-flex h-10 items-center justify-center rounded-md px-3 text-sm font-medium transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#24211d] disabled:cursor-not-allowed disabled:opacity-50",
        variants[variant],
        className,
      )}
      type={type}
      {...props}
    />
  );
}
