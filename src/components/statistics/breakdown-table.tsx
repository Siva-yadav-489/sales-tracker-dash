import { Card } from "@/components/ui/card";
import { formatCurrency, formatDecimal } from "@/lib/format";

export function BreakdownTable({ title, rows, amountLabel }: { title: string; rows: { period: string; litres: string; amount: string }[]; amountLabel: string }) {
  return <Card className="overflow-hidden"><div className="border-b border-sky-100 bg-blue-50 px-4 py-3"><h3 className="font-semibold text-slate-900">{title}</h3></div><div className="overflow-x-auto"><table className="w-full min-w-[420px] text-left text-sm"><thead className="bg-sky-50 text-slate-600"><tr><th className="px-4 py-3">Period</th><th className="px-4 py-3">Litres</th><th className="px-4 py-3">{amountLabel}</th></tr></thead><tbody>{rows.map((row) => <tr className="border-t border-[#d7e4f3]" key={row.period}><td className="px-4 py-3">{row.period}</td><td className="px-4 py-3">{formatDecimal(row.litres)} L</td><td className="px-4 py-3">{formatCurrency(row.amount)}</td></tr>)}{!rows.length ? <tr><td className="px-4 py-8 text-center text-zinc-500" colSpan={3}>No activity in this range.</td></tr> : null}</tbody></table></div></Card>;
}
