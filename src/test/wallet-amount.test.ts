import { describe, expect, it } from "vitest";
import { parseAmount } from "@/components/WalletModals";

describe("wallet amount shorthand", () => {
  it("expands k to thousands and m to millions", () => {
    expect(parseAmount("10k")).toBe(10_000);
    expect(parseAmount("1m")).toBe(1_000_000);
  });

  it("accepts uppercase suffixes, commas, and decimal shorthand", () => {
    expect(parseAmount("2.5K")).toBe(2_500);
    expect(parseAmount("1,250")).toBe(1_250);
  });

  it("rounds down fractional coins", () => {
    expect(parseAmount("1.2349k")).toBe(1_234);
  });

  it("rejects empty, non-numeric, zero, and negative amounts", () => {
    for (const raw of ["", "abc", "0", "0k", "-1m"]) {
      expect(parseAmount(raw)).toBeNull();
    }
  });
});
