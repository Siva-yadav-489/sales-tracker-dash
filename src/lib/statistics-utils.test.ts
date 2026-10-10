import { describe, expect, it } from "vitest";

import { defaultStatisticsRange, inclusiveDayCount, statisticsRange } from "./statistics-utils";

describe("statistics date ranges", () => {
  const fallback = { start: "2026-10-01", end: "2026-10-02" };

  it("defaults to the current calendar month through today", () => {
    expect(defaultStatisticsRange("2026-10-02")).toEqual(fallback);
  });

  it("uses valid, ascending business dates", () => {
    expect(statisticsRange("2026-09-15", "2026-10-02", fallback)).toEqual({ start: "2026-09-15", end: "2026-10-02" });
  });

  it("falls back for invalid or reversed ranges", () => {
    expect(statisticsRange("2026-02-30", "2026-10-02", fallback)).toEqual(fallback);
    expect(statisticsRange("2026-10-02", "2026-09-30", fallback)).toEqual(fallback);
  });

  it("counts inclusive calendar days in a range", () => {
    expect(inclusiveDayCount("2026-10-01", "2026-10-07")).toBe(7);
    expect(inclusiveDayCount("2026-10-07", "2026-10-07")).toBe(1);
  });
});
