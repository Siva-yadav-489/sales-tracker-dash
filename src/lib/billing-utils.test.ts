import { describe, expect, it } from "vitest";

import { billingPeriod, mayGeneratePeriod } from "./billing-utils";

describe("billing period rules", () => {
  it("uses calendar month boundaries including leap years", () => {
    expect(billingPeriod(2028, 2)).toEqual({ year: 2028, month: 2, start: "2028-02-01", end: "2028-02-29" });
  });

  it("permits completed periods and completed early terminations only", () => {
    const current = billingPeriod(2026, 10);
    expect(mayGeneratePeriod(current, "2026-10-31", "2026-10-02")).toBe(false);
    expect(mayGeneratePeriod(current, "2026-10-01", "2026-10-02")).toBe(true);
    expect(mayGeneratePeriod(billingPeriod(2026, 9), "2026-09-30", "2026-10-02")).toBe(true);
  });
});
