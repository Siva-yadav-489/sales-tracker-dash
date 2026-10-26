import { describe, expect, it } from "vitest";

import { billingPeriod, mayGeneratePeriod } from "./billing-utils";

describe("billing period rules", () => {
  it("uses calendar month boundaries including leap years", () => {
    expect(billingPeriod(2028, 2)).toEqual({ year: 2028, month: 2, start: "2028-02-01", end: "2028-02-29" });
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
