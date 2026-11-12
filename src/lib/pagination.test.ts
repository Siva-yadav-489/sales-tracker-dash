import { describe, expect, it } from "vitest";

import {
  calculatePageCount,
  clampPage,
  DEFAULT_PAGE_SIZE,
  parseDirectionParam,
  parseInvoicePaymentTypeListParam,
  parseInvoicePaymentTypeParam,
  parseInvoiceSortParam,
  parseInvoiceStatusListParam,
  parseInvoiceStatusParam,
  parseMilkTypeParam,
  parsePageParam,
  parseShiftParam,
} from "./pagination";

describe("pagination helpers", () => {
  it("uses 25 as the default page size", () => {
    expect(DEFAULT_PAGE_SIZE).toBe(25);
  });

  it("parses valid positive integer page params and falls back to 1", () => {
    expect(parsePageParam("3")).toBe(3);
    expect(parsePageParam("0")).toBe(1);
    expect(parsePageParam("-2")).toBe(1);
    expect(parsePageParam("abc")).toBe(1);
    expect(parsePageParam(undefined)).toBe(1);
    expect(parsePageParam(["2", "3"])).toBe(1);
  });

  it("calculates page count and clamps out-of-range pages", () => {
    expect(calculatePageCount(0, 25)).toBe(1);
    expect(calculatePageCount(25, 25)).toBe(1);
    expect(calculatePageCount(26, 25)).toBe(2);
    expect(clampPage(5, 26, 25)).toBe(2);
    expect(clampPage(0, 26, 25)).toBe(1);
  });

  it("parses sort direction, shift, and milk type params safely", () => {
    expect(parseDirectionParam("desc")).toBe("desc");
    expect(parseDirectionParam("invalid", "desc")).toBe("desc");
    expect(parseShiftParam("morning")).toBe("MORNING");
    expect(parseShiftParam("other")).toBe("ALL");
    expect(parseMilkTypeParam("buffalo")).toBe("BUFFALO");
    expect(parseMilkTypeParam("goat")).toBe("ALL");
  });

  it("parses billing status, payment type, and sort params safely", () => {
    expect(parseInvoiceStatusParam("unpaid")).toBe("ISSUED");
    expect(parseInvoiceStatusParam("issued")).toBe("ISSUED");
    expect(parseInvoiceStatusParam("paid")).toBe("PAID");
    expect(parseInvoiceStatusParam("overdue")).toBe("OVERDUE");
    expect(parseInvoiceStatusParam("cancelled")).toBe("CANCELLED");
    expect(parseInvoiceStatusParam("unknown")).toBe("ALL");

    expect(parseInvoicePaymentTypeParam("upi")).toBe("UPI");
    expect(parseInvoicePaymentTypeParam("cash")).toBe("CASH");
    expect(parseInvoicePaymentTypeParam("card")).toBe("ALL");

    expect(parseInvoiceStatusListParam("issued,overdue")).toEqual(["ISSUED", "OVERDUE"]);
    expect(parseInvoiceStatusListParam(["paid", "cancelled"])).toEqual(["PAID", "CANCELLED"]);
    expect(parseInvoicePaymentTypeListParam("cash,upi")).toEqual(["CASH", "UPI"]);
    expect(parseInvoicePaymentTypeListParam(undefined)).toEqual([]);

    expect(parseInvoiceSortParam("amount")).toBe("amount");
    expect(parseInvoiceSortParam("billableDays")).toBe("billableDays");
    expect(parseInvoiceSortParam("unknown", "partyName")).toBe("partyName");
  });
});

