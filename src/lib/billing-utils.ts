export type BillingPeriod = {
  year: number;
  month: number;
  start: string;
  end: string;
};

export function billingPeriod(year: number, month: number): BillingPeriod {
  if (!Number.isInteger(year) || year < 2000 || year > 9999) throw new Error("Choose a valid billing year.");
  if (!Number.isInteger(month) || month < 1 || month > 12) throw new Error("Choose a valid billing month.");
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return { year, month, start: `${year}-${String(month).padStart(2, "0")}-01`, end: `${year}-${String(month).padStart(2, "0")}-${lastDay}` };
}

export function indiaBusinessDate(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now);
  const value = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value;
  return `${value("year")}-${value("month")}-${value("day")}`;
}

export function mayGeneratePeriod(period: BillingPeriod, serviceEnd = period.end, today = indiaBusinessDate()) {
  return period.end < today || (serviceEnd < period.end && serviceEnd <= today);
}

export function defaultDueDate(billingPeriodEnd: string): string {
  const [y, m] = billingPeriodEnd.split("-").map(Number);
  if (!y || !m) return "";
  let nextY = y;
  let nextM = m + 1;
  if (nextM > 12) {
    nextM = 1;
    nextY += 1;
  }
  const dateObj = new Date(Date.UTC(nextY, nextM - 1, 5));
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(dateObj);
}

export function buildMonthDays(startDate: string, endDate: string): string[] {
  const dates: string[] = [];
  const [startY, startM, startD] = startDate.split("-").map(Number);
  const [endY, endM, endD] = endDate.split("-").map(Number);

  const current = new Date(Date.UTC(startY, startM - 1, startD));
  const end = new Date(Date.UTC(endY, endM - 1, endD));

  while (current <= end) {
    const y = current.getUTCFullYear();
    const m = String(current.getUTCMonth() + 1).padStart(2, "0");
    const d = String(current.getUTCDate()).padStart(2, "0");
    dates.push(`${y}-${m}-${d}`);
    current.setUTCDate(current.getUTCDate() + 1);
  }
  return dates;
}
