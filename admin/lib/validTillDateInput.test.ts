import { describe, expect, it } from "vitest";
import { formatValidTillDisplay, formatValidTillMonthFilterDisplay, normalizeValidTillMonthFilter, splitValidTillMonthFilter, joinValidTillMonthFilter, validTillToHtmlDateInput, validTillToMonthYear } from "./validTillDateInput";

describe("formatValidTillDisplay", () => {
  it("formats ISO timestamps as dd-mm-yyyy without time", () => {
    expect(formatValidTillDisplay("2026-06-03T00:00:00.000Z")).toBe("03-06-2026");
    expect(formatValidTillDisplay("2026-07-31T00:00:00.000Z")).toBe("31-07-2026");
  });

  it("returns dash for empty values", () => {
    expect(formatValidTillDisplay("")).toBe("-");
    expect(formatValidTillDisplay("-")).toBe("-");
  });
});

describe("validTillToHtmlDateInput", () => {
  it("returns yyyy-mm-dd when already in HTML date format", () => {
    expect(validTillToHtmlDateInput("2027-12-31")).toBe("2027-12-31");
  });

  it("parses dd-mm-yyyy display format", () => {
    expect(validTillToHtmlDateInput("31-12-2028")).toBe("2028-12-31");
  });

  it("parses ISO datetime from API without local timezone drift", () => {
    expect(validTillToHtmlDateInput("2026-03-03T00:00:00.000Z")).toBe("2026-03-03");
    expect(validTillToHtmlDateInput("2026-03-03T18:30:00.000Z")).toBe("2026-03-03");
  });

  it("returns empty for blank or dash placeholders", () => {
    expect(validTillToHtmlDateInput("")).toBe("");
    expect(validTillToHtmlDateInput("-")).toBe("");
  });
});

describe("validTill month/year helpers", () => {
  it("extracts YYYY-MM from API date strings", () => {
    expect(validTillToMonthYear("2027-12-31T00:00:00.000Z")).toBe("2027-12");
    expect(validTillToMonthYear("31-12-2028")).toBe("2028-12");
  });

  it("normalizes month filter values", () => {
    expect(normalizeValidTillMonthFilter("2027-12")).toBe("2027-12");
    expect(normalizeValidTillMonthFilter("2027-12-15")).toBe("2027-12");
    expect(normalizeValidTillMonthFilter("12-2027")).toBe("2027-12");
    expect(normalizeValidTillMonthFilter("6/2027")).toBe("2027-06");
  });

  it("splits and joins month/year filter parts", () => {
    expect(splitValidTillMonthFilter("2027-12")).toEqual({ year: "2027", month: "12" });
    expect(joinValidTillMonthFilter("2027", "12")).toBe("2027-12");
    expect(joinValidTillMonthFilter("2027", "")).toBe("");
  });

  it("formats display as mm-yyyy", () => {
    expect(formatValidTillMonthFilterDisplay("2027-12")).toBe("12-2027");
    expect(formatValidTillMonthFilterDisplay("12-2027")).toBe("12-2027");
    expect(formatValidTillMonthFilterDisplay("")).toBe("");
  });
});
