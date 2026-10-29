import { describe, expect, it } from "vitest";

import { billingPeriod, buildMonthDays, defaultDueDate, mayGeneratePeriod } from "./billing-utils";

describe("billing period rules", () => {
  it("uses calendar month boundaries including leap years", () => {
    expect(billingPeriod(2028, 2)).toEqual({ year: 2028, month: 2, start: "2028-02-01", end: "2028-02-29" });
  });

  it("calculates default due date as 5th of next month", () => {
    expect(defaultDueDate("2026-09-30")).toMatch(/05 Oct 2026/);
    expect(defaultDueDate("2026-12-31")).toMatch(/05 Jan 2027/);
  });

  it("builds all month days and ends early if leaving before month ends", () => {
    const fullSep = buildMonthDays("2026-09-01", "2026-09-30");
    expect(fullSep.length).toBe(30);
    expect(fullSep[0]).toBe("2026-09-01");
    expect(fullSep[29]).toBe("2026-09-30");

    const earlyLeave = buildMonthDays("2026-09-01", "2026-09-17");
    expect(earlyLeave.length).toBe(17);
    expect(earlyLeave[16]).toBe("2026-09-17");
  });

  it("permits completed periods and completed early terminations only", () => {
    const current = billingPeriod(2026, 10);
    // Active customer whose service goes until month end cannot be generated during the ongoing month:
    expect(mayGeneratePeriod(current, "2026-10-31", "2026-10-02")).toBe(false);
    // Inactive customer who departed on Oct 1 can be generated on or after Oct 1:
    expect(mayGeneratePeriod(current, "2026-10-01", "2026-10-02")).toBe(true);
    // Inactive customer who left on Oct 15 can be generated on Oct 15:
    expect(mayGeneratePeriod(current, "2026-10-15", "2026-10-15")).toBe(true);
    // Cannot generate early termination for future dates before they actually happen:
    expect(mayGeneratePeriod(current, "2026-10-20", "2026-10-15")).toBe(false);
    // Previous completed month can always be generated:
    expect(mayGeneratePeriod(billingPeriod(2026, 9), "2026-09-30", "2026-10-02")).toBe(true);
  });
});
