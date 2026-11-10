import dns from "node:dns";
import { describe, expect, it } from "vitest";

import { installNeonDnsFallback, withVerifyFullSsl } from "./connection";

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

describe("installNeonDnsFallback", () => {
  it("preserves non-neon lookups transparently", async () => {
    installNeonDnsFallback();

    const result = await new Promise<{ address: string; family: number }>((resolve, reject) => {
      dns.lookup("127.0.0.1", (err, address, family) => {
        if (err) reject(err);
        else resolve({ address, family });
      });
    });

    expect(result.address).toBe("127.0.0.1");
    expect(result.family).toBe(4);
  });

  it("resolves non-neon lookups with { all: true } as an array", async () => {
    installNeonDnsFallback();

    const addresses = await new Promise<dns.LookupAddress[]>((resolve, reject) => {
      dns.lookup("127.0.0.1", { all: true }, (err, res) => {
        if (err) reject(err);
        else resolve(res);
      });
    });

    expect(Array.isArray(addresses)).toBe(true);
    expect(addresses.length).toBeGreaterThan(0);
    expect(addresses[0].address).toBe("127.0.0.1");
  });
});
