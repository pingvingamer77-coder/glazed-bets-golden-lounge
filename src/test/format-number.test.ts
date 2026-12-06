import { describe, expect, it } from "vitest";
import { formatNumber } from "@/lib/utils";

describe("formatNumber", () => {
  it("formats thousands with lowercase k", () => {
    expect(formatNumber(1000)).toBe("1k");
    expect(formatNumber(10000)).toBe("10k");
    expect(formatNumber(15500)).toBe("15.5k");
  });

  it("formats millions and billions while removing trailing zero decimals", () => {
    expect(formatNumber(1000000)).toBe("1m");
    expect(formatNumber(1250000)).toBe("1.25m");
    expect(formatNumber(1000000000)).toBe("1B");
    expect(formatNumber(2500000000)).toBe("2.5B");
  });

  it("leaves numbers below one thousand unchanged", () => {
    expect(formatNumber(999)).toBe("999");
  });
});
