import { cn } from "@/lib/utils";

export interface LogoProps {
  size?: "sm" | "md" | "lg" | "xl";
  showText?: boolean;
  subtitle?: string;
  className?: string;
  textClassName?: string;
}

/**
 * Reusable Milk Bottle Icon matching the signature bottle silhouette
 * with uniform neck diameter at the top (no varying/tapering diameter),
 * flush milk liquid fill without any gaps against the bottle walls, and clean cap contour.
 */
export function MilkBottleIcon({
  className,
  size = 24,
  liquidColor = "currentColor",
  capColor = "currentColor",
  bottleColor = "currentColor",
}: {
  className?: string;
  size?: number | string;
  liquidColor?: string;
  capColor?: string;
  bottleColor?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 160"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("shrink-0", className)}
    >
      {/* Milk Liquid Fill (fills seamlessly flush to the bottle walls without any gap) */}
      <path
        d="M 18 70 C 28 65, 38 75, 50 71 C 62 67, 72 74, 82 70 L 82 142 C 82 151, 75 157, 66 157 L 34 157 C 25 157, 18 151, 18 142 Z"
        fill={liquidColor}
      />

      {/* Bottle Glass Silhouette (straight neck with uniform diameter from y=16 down to y=36) */}
      <path
        d="M 36 16 L 36 36 C 36 52, 18 56, 18 70 L 18 142 C 18 151, 25 157, 34 157 L 66 157 C 75 157, 82 151, 82 142 L 82 70 C 82 56, 64 52, 64 36 L 64 16"
        stroke={bottleColor}
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Bottle Cap */}
      <path
        d="M 32 17 L 32 10 C 32 7, 35 5, 40 5 L 60 5 C 65 5, 68 7, 68 10 L 68 17 Z"
        fill={capColor}
      />
    </svg>
  );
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
    sm: 18,
    md: 21,
    lg: 28,
    xl: 38,
  };

  return (
    <div
      className={cn(
        "bg-brand-primary flex items-center justify-center shrink-0 shadow-xs shadow-brand-primary/25 transition-all",
        sizeClasses[size],
        className
      )}
    >
      <MilkBottleIcon
        size={svgSizes[size]}
        capColor="#FFFFFF"
        bottleColor="#FFFFFF"
        liquidColor="#FFFFFF"
      />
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
