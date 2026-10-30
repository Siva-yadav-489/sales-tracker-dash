import { describe, expect, it } from "vitest";

import { withVerifyFullSsl } from "./connection";

describe("withVerifyFullSsl", () => {
  it("upgrades sslmode=require to verify-full", () => {
    expect(withVerifyFullSsl("postgresql://user:pass@host/db?sslmode=require")).toBe(
      "postgresql://user:pass@host/db?sslmode=verify-full",
    );
  });

  it("appends sslmode when the URL has no SSL parameter", () => {
    expect(withVerifyFullSsl("postgresql://user:pass@host/db")).toBe(
      "postgresql://user:pass@host/db?sslmode=verify-full",
    );
  });

  it("leaves verify-full unchanged", () => {
    expect(withVerifyFullSsl("postgresql://user:pass@host/db?sslmode=verify-full&channel_binding=require")).toBe(
      "postgresql://user:pass@host/db?sslmode=verify-full&channel_binding=require",
    );
  });
});
