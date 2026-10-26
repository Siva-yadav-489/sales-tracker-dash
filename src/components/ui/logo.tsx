import { cn } from "@/lib/utils";

export interface LogoProps {
  size?: "sm" | "md" | "lg" | "xl";
  showText?: boolean;
  subtitle?: string;
  className?: string;
  textClassName?: string;
}

export function LogoIcon({
  size = "md",
  className,
}: {
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
}) {
  const sizeClasses = {
    sm: "w-8 h-8 rounded-xl",
    md: "w-9 h-9 rounded-xl",
    lg: "w-12 h-12 rounded-2xl",
    xl: "w-16 h-16 rounded-2xl",
  };

  const svgSizes = {
    sm: { width: 18, height: 18 },
    md: { width: 20, height: 20 },
    lg: { width: 26, height: 26 },
    xl: { width: 36, height: 36 },
  };

  return (
    <div
      className={cn(
        "bg-[#1C693C] flex items-center justify-center shrink-0 shadow-sm shadow-[#1C693C]/20 transition-all",
        sizeClasses[size],
        className
      )}
    >
      <svg
        width={svgSizes[size].width}
        height={svgSizes[size].height}
        viewBox="0 0 24 24"
        fill="none"
      >
        <path
          d="M12 2C12 2 5.5 10.5 5.5 15.5C5.5 19.09 8.41 22 12 22C15.59 22 18.5 19.09 18.5 15.5C18.5 10.5 12 2 12 2Z"
          fill="white"
        />
      </svg>
    </div>
  );
}

export function Logo({
  size = "md",
  showText = true,
  subtitle,
  className,
  textClassName,
}: LogoProps) {
  const titleSizes = {
    sm: "text-base",
    md: "text-base",
    lg: "text-xl",
    xl: "text-2xl",
  };

  const subtitleSizes = {
    sm: "text-[10px]",
    md: "text-[11px]",
    lg: "text-xs",
    xl: "text-sm",
  };

  return (
    <div className={cn("flex items-center gap-2.5 min-w-0 shrink-0", className)}>
      <LogoIcon size={size} />
      {showText && (
        <div className={cn("min-w-0", textClassName)}>
          <span
            className={cn(
              "font-heading font-extrabold tracking-tight text-gray-900 leading-tight block truncate",
              titleSizes[size]
            )}
          >
            MilkKaatha
          </span>
          {subtitle && (
            <p
              className={cn(
                "font-medium text-gray-500 uppercase tracking-wider",
                subtitleSizes[size]
              )}
            >
              {subtitle}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
