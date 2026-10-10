import { formatDecimal } from "@/lib/format";

function rupees(value: string) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return value;
  return Number.isInteger(numeric) ? String(numeric) : formatDecimal(numeric);
}

export function SummaryChips({
  partyLabel,
  activeCount,
  prices,
  cowCount,
  buffaloCount,
}: {
  partyLabel: "customers" | "suppliers";
  activeCount: number;
  prices: { price: string; count: number }[];
  cowCount: number;
  buffaloCount: number;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      <span className="rounded-full bg-sky-100 px-2.5 py-1 text-xs font-medium text-sky-950 sm:text-sm">
        Active {partyLabel}: {activeCount}
      </span>
      {prices.map((group) => (
        <span className="rounded-full bg-[#e1eefb] px-2.5 py-1 text-xs font-medium text-[#24384f] sm:text-sm" key={group.price}>
          ₹{rupees(group.price)} {partyLabel}: {group.count}
        </span>
      ))}
      <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-medium text-amber-950 sm:text-sm">
        Cow milk: {cowCount}
      </span>
      <span className="rounded-full bg-orange-100 px-2.5 py-1 text-xs font-medium text-orange-950 sm:text-sm">
        Buffalo milk: {buffaloCount}
      </span>
    </div>
  );
}
