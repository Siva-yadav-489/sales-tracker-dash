export const DEFAULT_PAGE_SIZE = 25;

export type SortDirection = "asc" | "desc";

export function parseSingleParam(
  value: string | string[] | undefined,
): string | undefined {
  return typeof value === "string" ? value : undefined;
}

export function parsePageParam(value: string | string[] | undefined): number {
  const raw = parseSingleParam(value);
  if (!raw) return 1;
  const parsed = Number(raw);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : 1;
}

export function parseDirectionParam(
  value: string | string[] | undefined,
  fallback: SortDirection = "asc",
): SortDirection {
  const raw = parseSingleParam(value);
  if (raw === "desc") return "desc";
  if (raw === "asc") return "asc";
  return fallback;
}

export function parseShiftParam(
  value: string | string[] | undefined,
): "ALL" | "MORNING" | "EVENING" {
  const raw = parseSingleParam(value)?.toUpperCase();
  return raw === "MORNING" || raw === "EVENING" ? raw : "ALL";
}

export function parseMilkTypeParam(
  value: string | string[] | undefined,
): "ALL" | "COW" | "BUFFALO" {
  const raw = parseSingleParam(value)?.toUpperCase();
  return raw === "COW" || raw === "BUFFALO" ? raw : "ALL";
}

export type InvoiceSort =
  | "partyName"
  | "billableDays"
  | "amount"
  | "paymentType"
  | "status"
  | "paidAt";

export type InvoiceStatusFilter = "ALL" | "ISSUED" | "PAID" | "OVERDUE" | "CANCELLED";
export type InvoicePaymentTypeFilter = "ALL" | "CASH" | "UPI";

export function parseInvoiceStatusParam(
  value: string | string[] | undefined,
): InvoiceStatusFilter {
  const raw = parseSingleParam(value)?.toUpperCase();
  if (raw === "UNPAID" || raw === "ISSUED") return "ISSUED";
  if (raw === "PAID") return "PAID";
  if (raw === "OVERDUE") return "OVERDUE";
  if (raw === "CANCELLED") return "CANCELLED";
  return "ALL";
}

export function parseInvoiceStatusListParam(
  value: string | string[] | undefined,
): InvoiceStatusFilter[] {
  if (!value) return [];
  const rawList = Array.isArray(value) ? value : value.split(",");
  const result: InvoiceStatusFilter[] = [];
  for (const item of rawList) {
    const raw = item.trim().toUpperCase();
    if (raw === "UNPAID" || raw === "ISSUED") {
      if (!result.includes("ISSUED")) result.push("ISSUED");
    } else if (raw === "PAID") {
      if (!result.includes("PAID")) result.push("PAID");
    } else if (raw === "OVERDUE") {
      if (!result.includes("OVERDUE")) result.push("OVERDUE");
    } else if (raw === "CANCELLED") {
      if (!result.includes("CANCELLED")) result.push("CANCELLED");
    }
  }
  return result;
}

export function parseInvoicePaymentTypeParam(
  value: string | string[] | undefined,
): InvoicePaymentTypeFilter {
  const raw = parseSingleParam(value)?.toUpperCase();
  if (raw === "CASH" || raw === "UPI") return raw;
  return "ALL";
}

export function parseInvoicePaymentTypeListParam(
  value: string | string[] | undefined,
): InvoicePaymentTypeFilter[] {
  if (!value) return [];
  const rawList = Array.isArray(value) ? value : value.split(",");
  const result: InvoicePaymentTypeFilter[] = [];
  for (const item of rawList) {
    const raw = item.trim().toUpperCase();
    if (raw === "CASH" && !result.includes("CASH")) result.push("CASH");
    if (raw === "UPI" && !result.includes("UPI")) result.push("UPI");
  }
  return result;
}

export function parseInvoiceSortParam(
  value: string | string[] | undefined,
  fallback: InvoiceSort = "partyName",
): InvoiceSort {
  const raw = parseSingleParam(value);
  if (
    raw === "partyName" ||
    raw === "billableDays" ||
    raw === "amount" ||
    raw === "paymentType" ||
    raw === "status" ||
    raw === "paidAt"
  ) {
    return raw;
  }
  return fallback;
}

export function calculatePageCount(
  total: number,
  pageSize: number = DEFAULT_PAGE_SIZE,
): number {
  if (total <= 0) return 1;
  return Math.max(1, Math.ceil(total / pageSize));
}

export function clampPage(
  page: number,
  total: number,
  pageSize: number = DEFAULT_PAGE_SIZE,
): number {
  const pageCount = calculatePageCount(total, pageSize);
  return Math.min(Math.max(1, page), pageCount);
}

