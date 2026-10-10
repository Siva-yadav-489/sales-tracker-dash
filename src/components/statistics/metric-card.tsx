import { Card } from "@/components/ui/card";
import { formatDecimal } from "@/lib/format";

export function MetricCard({ label, value, suffix = "" }: { label: string; value: string | number; suffix?: string }) {
  const displayValue = typeof value === "string" && /^-?\d+(\.\d+)?$/.test(value) ? formatDecimal(value) : value;
  return <Card className="bg-sky-50 p-3 sm:p-4"><p className="text-xs text-slate-600 sm:text-sm">{label}</p><p className="mt-1 text-base font-semibold break-words text-slate-900 sm:text-xl">{displayValue}{suffix}</p></Card>;
}
