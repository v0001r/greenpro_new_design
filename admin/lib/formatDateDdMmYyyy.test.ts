import { describe, expect, it } from "vitest";
import { formatDateDdMmYyyy, formatPaymentCreatedOn } from "./formatDateDdMmYyyy";

describe("formatDateDdMmYyyy", () => {
  it("formats Date objects as dd-mm-yyyy", () => {
    expect(formatDateDdMmYyyy(new Date(2026, 5, 3))).toBe("03-06-2026");
  });

  it("passes through existing dd-mm-yyyy values", () => {
    expect(formatDateDdMmYyyy("03-06-2026")).toBe("03-06-2026");
  });

  it("converts legacy long month format", () => {
    expect(formatDateDdMmYyyy("11 March, 2026")).toBe("11-03-2026");
  });

  it("converts ISO date strings", () => {
    expect(formatDateDdMmYyyy("2026-06-03T10:15:00.000Z")).toMatch(/^\d{2}-\d{2}-2026$/);
  });

  it("returns empty string for invalid input", () => {
    expect(formatDateDdMmYyyy("")).toBe("");
    expect(formatDateDdMmYyyy(undefined)).toBe("");
    expect(formatDateDdMmYyyy("not-a-date")).toBe("");
  });
});

describe("formatPaymentCreatedOn", () => {
  it("returns em dash for empty values", () => {
    expect(formatPaymentCreatedOn("")).toBe("—");
    expect(formatPaymentCreatedOn(null)).toBe("—");
  });

  it("formats payment dates consistently", () => {
    expect(formatPaymentCreatedOn("3 June, 2026")).toBe("03-06-2026");
  });
});
