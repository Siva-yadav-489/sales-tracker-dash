import { describe, expect, it } from "vitest";
import { formatCurrency, formatDate, formatDateOrPeriod, formatDecimal, formatMonthYear } from "./format";

describe("format utilities", () => {
  it("formats decimal and currency correctly", () => {
    expect(formatDecimal(25)).toBe("25.00");
    expect(formatDecimal("12.5")).toBe("12.50");
    expect(formatCurrency(50)).toBe("₹50.00");
  });

  it("formats date as DD-MM-YYYY", () => {
    expect(formatDate("2026-10-11")).toBe("11-10-2026");
    expect(formatDate("2026-05-01")).toBe("01-05-2026");
    const d = new Date(2026, 9, 11);
    expect(formatDate(d)).toBe("11-10-2026");
    expect(formatDate(null)).toBe("");
    expect(formatDate(undefined)).toBe("");
  });

  it("formats month-year as MM-YYYY", () => {
    expect(formatMonthYear("2026-10")).toBe("10-2026");
    expect(formatMonthYear("2026-04-15")).toBe("04-2026");
    expect(formatMonthYear({ year: 2026, month: 3 })).toBe("03-2026");
    expect(formatMonthYear({ year: 2026, month: 12 })).toBe("12-2026");
  });

  it("formats date or period dynamically", () => {
    expect(formatDateOrPeriod("2026-10-11")).toBe("11-10-2026");
    expect(formatDateOrPeriod("2026-10")).toBe("10-2026");
    expect(formatDateOrPeriod("Vendor A")).toBe("Vendor A");
  });
});
