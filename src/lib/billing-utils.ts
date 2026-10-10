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

export function mayGeneratePeriod(period: BillingPeriod, serviceEnd: string, today = indiaBusinessDate()) {
  return period.end < today || (serviceEnd < period.end && serviceEnd <= today);
}
