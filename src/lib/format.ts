export function formatDecimal(value: string | number) {
  const numericValue = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(numericValue)) return "0.00";

  return new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(numericValue);
}

export function formatCurrency(value: string | number) {
  return `₹${formatDecimal(value)}`;
}

export function formatDate(value: string | Date | null | undefined): string {
  if (!value) return "";
  if (value instanceof Date) {
    const day = String(value.getDate()).padStart(2, "0");
    const month = String(value.getMonth() + 1).padStart(2, "0");
    const year = value.getFullYear();
    return `${day}-${month}-${year}`;
  }

  const raw = String(value).trim();
  const dateMatch = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (dateMatch) {
    const [, year, month, day] = dateMatch;
    return `${day}-${month}-${year}`;
  }

  return raw;
}

export function formatMonthYear(
  value: string | { year: number; month: number } | null | undefined,
): string {
  if (!value) return "";
  if (typeof value === "object") {
    const month = String(value.month).padStart(2, "0");
    return `${month}-${value.year}`;
  }

  const raw = String(value).trim();
  const ymMatch = raw.match(/^(\d{4})-(\d{2})/);
  if (ymMatch) {
    const [, year, month] = ymMatch;
    return `${month}-${year}`;
  }

  return raw;
}

export function formatDateOrPeriod(value: string | null | undefined): string {
  if (!value) return "";
  const raw = String(value).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return formatDate(raw);
  if (/^\d{4}-\d{2}$/.test(raw)) return formatMonthYear(raw);
  return raw;
}
