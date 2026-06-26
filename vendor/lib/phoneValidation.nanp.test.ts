import { describe, expect, it } from "vitest";
import {
  formatNanpNationalDisplay,
  isNanpDialCode,
  validateIndiaNationalMobileOnChange,
  validatePhone,
} from "./phoneValidation";

const INDIA_MSG = {
  empty: "required",
  prefix: "prefix",
  tenDigits: "ten",
  incomplete: "incomplete",
};

describe("NANP phone helpers", () => {
  it("formats Canadian-style national numbers", () => {
    expect(formatNanpNationalDisplay("4376848686")).toBe("(437) 684-8686");
    expect(formatNanpNationalDisplay("437")).toBe("(437");
    expect(formatNanpNationalDisplay("437684")).toBe("(437) 684");
  });

  it("detects +1 dial code", () => {
    expect(isNanpDialCode("+1")).toBe(true);
    expect(isNanpDialCode("+91")).toBe(false);
  });

  it("accepts valid Canadian numbers with CA region", () => {
    expect(
      validatePhone(
        { countryCode: "+1", number: "4376848686" },
        true,
        "Phone number",
        "CA"
      )
    ).toBeNull();
  });

  it("rejects incomplete NANP numbers", () => {
    expect(
      validatePhone(
        { countryCode: "+1", number: "437684" },
        true,
        "Phone number",
        "CA"
      )
    ).toMatch(/invalid/i);
  });

  it("rejects invalid NANP numbers even at 10 digits", () => {
    expect(
      validatePhone(
        { countryCode: "+1", number: "0000000000" },
        true,
        "Phone number",
        "CA"
      )
    ).toMatch(/invalid/i);
  });
});

describe("validateIndiaNationalMobileOnChange", () => {
  it("uses incomplete message while typing before 10 digits when provided", () => {
    expect(validateIndiaNationalMobileOnChange("9", INDIA_MSG)).toBe("incomplete");
    expect(validateIndiaNationalMobileOnChange("987654321", INDIA_MSG)).toBe("incomplete");
  });

  it("no incomplete error when incomplete message omitted", () => {
    const msg = { empty: "e", prefix: "p", tenDigits: "t" };
    expect(validateIndiaNationalMobileOnChange("987654321", msg)).toBe(true);
  });

  it("validates full length on 10th digit", () => {
    expect(validateIndiaNationalMobileOnChange("9876543210", INDIA_MSG)).toBe(true);
  });

  it("rejects bad first digit immediately", () => {
    expect(validateIndiaNationalMobileOnChange("5", INDIA_MSG)).toBe("prefix");
  });

  it("truncates extra digits so 10 valid digits still pass", () => {
    expect(validateIndiaNationalMobileOnChange("9876543210999", INDIA_MSG)).toBe(true);
  });
});
