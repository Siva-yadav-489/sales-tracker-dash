import { Card } from "@/components/ui/card";
import { formatDecimal } from "@/lib/format";

export function MetricCard({ label, value, suffix = "" }: { label: string; value: string | number; suffix?: string }) {
  const displayValue = typeof value === "string" && /^-?\d+(\.\d+)?$/.test(value) ? formatDecimal(value) : value;
  return <Card className="bg-sky-50 p-4"><p className="text-sm text-slate-600">{label}</p><p className="mt-1 text-xl font-semibold text-slate-900">{displayValue}{suffix}</p></Card>;
}
