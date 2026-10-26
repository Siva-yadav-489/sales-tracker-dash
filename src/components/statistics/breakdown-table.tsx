import { Card } from "@/components/ui/card";
import { formatCurrency, formatDateOrPeriod, formatDecimal } from "@/lib/format";

export function BreakdownTable({ title, rows, amountLabel }: { title: string; rows: { period: string; litres: string; amount: string }[]; amountLabel: string }) {
  return (
    <Card className="overflow-hidden">
      <div className="border-b border-gray-100 bg-gray-50/80 px-4 py-3 sm:px-5">
        <h3 className="font-heading font-bold text-sm text-gray-900">{title}</h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs sm:text-sm">
          <thead className="bg-gray-50/50 text-xs font-bold uppercase tracking-wider text-gray-500 border-b border-gray-100">
            <tr>
              <th className="px-3 py-2.5 sm:px-5 sm:py-3 whitespace-nowrap">Period</th>
              <th className="px-3 py-2.5 sm:px-5 sm:py-3 whitespace-nowrap">Litres</th>
              <th className="px-3 py-2.5 sm:px-5 sm:py-3 whitespace-nowrap">{amountLabel}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {rows.map((row) => (
              <tr className="hover:bg-gray-50/50 transition-colors" key={row.period}>
                <td className="px-3 py-2.5 sm:px-5 sm:py-3 whitespace-nowrap font-medium text-gray-900">{formatDateOrPeriod(row.period)}</td>
                <td className="px-3 py-2.5 sm:px-5 sm:py-3 whitespace-nowrap font-semibold text-gray-700 tabular-nums">{formatDecimal(row.litres)} L</td>
                <td className="px-3 py-2.5 sm:px-5 sm:py-3 whitespace-nowrap font-bold text-gray-900 tabular-nums">{formatCurrency(row.amount)}</td>
              </tr>
            ))}
            {!rows.length ? <tr><td className="px-4 py-8 text-center text-gray-500" colSpan={3}>No activity in this range.</td></tr> : null}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
