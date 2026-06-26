import { describe, expect, it } from "vitest";
import { formatQuickViewAmount } from "./quickViewHelpers";

describe("formatQuickViewAmount", () => {
  it("returns 0.00 for zero or missing fee", () => {
    expect(formatQuickViewAmount(0)).toBe("0.00");
    expect(formatQuickViewAmount(-1)).toBe("0.00");
    expect(formatQuickViewAmount(Number.NaN)).toBe("0.00");
  });

  it("formats positive amounts with two decimals", () => {
    expect(formatQuickViewAmount(1234.5)).toBe("1,234.50");
  });
});
