import { indiaBusinessDate } from "./billing-utils";

export type StatisticsRange = { start: string; end: string };

function isBusinessDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function defaultStatisticsRange(today = indiaBusinessDate()): StatisticsRange {
  return { start: `${today.slice(0, 7)}-01`, end: today };
}

export function statisticsRange(start: string | undefined, end: string | undefined, fallback = defaultStatisticsRange()): StatisticsRange {
  const range = { start: start && isBusinessDate(start) ? start : fallback.start, end: end && isBusinessDate(end) ? end : fallback.end };
  return range.start <= range.end ? range : fallback;
}

export function inclusiveDayCount(start: string, end: string) {
  const from = Date.parse(`${start}T00:00:00Z`);
  const to = Date.parse(`${end}T00:00:00Z`);
  return Math.round((to - from) / 86_400_000) + 1;
}
