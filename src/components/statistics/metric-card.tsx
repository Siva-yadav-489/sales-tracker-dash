import { Card } from "@/components/ui/card";
import { formatDecimal } from "@/lib/format";

export function MetricCard({ label, value, suffix = "" }: { label: string; value: string | number; suffix?: string }) {
  const displayValue = typeof value === "string" && /^-?\d+(\.\d+)?$/.test(value) ? formatDecimal(value) : value;
  return (
    <Card className="bg-white border border-gray-200/80 p-3 sm:p-5 shadow-xs rounded-2xl hover:shadow-md transition-shadow">
      <p className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-gray-500 leading-tight line-clamp-2 min-h-[26px] flex items-center">
        {label}
      </p>
      <p className="mt-1 font-heading font-extrabold text-base sm:text-2xl text-gray-900 tabular-nums whitespace-nowrap tracking-tight">
        {displayValue}
        {suffix && <span className="text-xs sm:text-sm font-semibold text-gray-500 ml-0.5">{suffix}</span>}
      </p>
    </Card>
  );
}
