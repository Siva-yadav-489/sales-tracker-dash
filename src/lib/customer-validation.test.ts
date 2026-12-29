import { describe, expect, it } from "vitest";

import {
  customerFormSchema,
  deliveryFormSchema,
  previousBusinessDate,
  purchaseFormSchema,
  subscriptionFormSchema,
  supplierFormSchema,
  trimTrailingZeros,
  zodFieldErrors,
} from "./customer-validation";

describe("customer validation", () => {
  it("allows empty or omitted phone and address for customers and suppliers", () => {
    const customerRes = customerFormSchema.safeParse({
      name: "Ramesh Kumar",
      email: "",
      phone: "",
      address: "",
      milkType: "COW",
      timePreference: "MORNING",
    });
    expect(customerRes.success).toBe(true);

    const supplierRes = supplierFormSchema.safeParse({
      name: "Suresh Milk Farm",
      email: "",
      milkType: "BUFFALO",
      timePreference: "MORNING",
    });
    expect(supplierRes.success).toBe(true);
  });

  it("accepts valid fractional subscription quantities and prices", () => {
    expect(subscriptionFormSchema.safeParse({
      startDate: "2026-09-27",
      costPerLitre: "60.50",
      defaultQuantity: "1.250",
    }).success).toBe(true);
  });

  it("rejects zero quantities and impossible business dates", () => {
    expect(subscriptionFormSchema.safeParse({
      startDate: "2026-02-30",
      costPerLitre: "60.50",
      defaultQuantity: "1",
    }).success).toBe(false);
    expect(deliveryFormSchema.safeParse({
      customerId: "ef4b4cc1-7e58-4871-b359-88501f9d0f10",
      deliveryDate: "2026-09-27",
      status: "DELIVERED",
      quantity: "0.000",
    }).success).toBe(false);
  });

  it("enforces length bounds on addresses and decimal integer limits", () => {
    expect(customerFormSchema.safeParse({
      name: "Ramesh",
      milkType: "COW",
      timePreference: "MORNING",
      address: "A".repeat(501),
    }).success).toBe(false);

    expect(subscriptionFormSchema.safeParse({
      startDate: "2026-09-27",
      costPerLitre: "99999999999.00", // 11 digits integer part
      defaultQuantity: "1.000",
    }).success).toBe(false);
  });

  it("closes an old subscription on the preceding business date", () => {
    expect(previousBusinessDate("2026-03-01")).toBe("2026-02-28");
  });

  it("validates supplier purchases without using floating point values", () => {
    expect(purchaseFormSchema.safeParse({
      supplierId: "ef4b4cc1-7e58-4871-b359-88501f9d0f10",
      purchaseDate: "2026-09-27",
      status: "PURCHASED",
      quantity: "12.750",
    }).success).toBe(true);
    expect(purchaseFormSchema.safeParse({
      supplierId: "ef4b4cc1-7e58-4871-b359-88501f9d0f10",
      purchaseDate: "2026-09-27",
      status: "PURCHASED",
      quantity: "0",
    }).success).toBe(false);
  });

  it("maps zod issues to per-field errors and trims trailing zeros safely", () => {
    const result = subscriptionFormSchema.safeParse({
      startDate: "",
      costPerLitre: "",
      defaultQuantity: "0",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(zodFieldErrors(result.error)).toEqual({
        startDate: "Start date is required.",
        costPerLitre: "Price per litre is required.",
        defaultQuantity: "Enter a positive quantity with up to three decimals.",
      });
    }

    expect(trimTrailingZeros("1.000")).toBe("1");
    expect(trimTrailingZeros("1.500")).toBe("1.5");
    expect(trimTrailingZeros("1.250")).toBe("1.25");
    expect(trimTrailingZeros("1.125")).toBe("1.125");
    expect(trimTrailingZeros("10")).toBe("10");
  });
});
