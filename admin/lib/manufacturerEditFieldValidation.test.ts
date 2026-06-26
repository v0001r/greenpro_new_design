import { describe, expect, it } from "vitest";
import {
  getManufacturerNameSubmitError,
  getManufacturerVendorNameLiveError,
  getVendorNameOnChangeError,
  getVendorNameSubmitError,
  MANUFACTURER_VENDOR_NAME_MAX_MSG,
  MANUFACTURER_VENDOR_NAME_MIN_MSG,
} from "./manufacturerEditFieldValidation";

describe("getManufacturerVendorNameLiveError", () => {
  it("returns nothing when empty", () => {
    expect(getManufacturerVendorNameLiveError("")).toBeUndefined();
    expect(getManufacturerVendorNameLiveError("   ")).toBeUndefined();
  });

  it("shows min error when trimmed length is below 3", () => {
    expect(getManufacturerVendorNameLiveError("ab")).toBe(MANUFACTURER_VENDOR_NAME_MIN_MSG);
  });

  it("shows max error at 75 characters", () => {
    const long = "a".repeat(75);
    expect(getManufacturerVendorNameLiveError(long)).toBe(MANUFACTURER_VENDOR_NAME_MAX_MSG);
  });

  it("clears error for valid length", () => {
    expect(getManufacturerVendorNameLiveError("Green Pro")).toBeUndefined();
  });
});

describe("getVendorNameOnChangeError", () => {
  it("requires non-empty vendor name", () => {
    expect(getVendorNameOnChangeError("")).toBe("Vendor name is required");
    expect(getVendorNameOnChangeError("   ")).toBe("Vendor name is required");
  });

  it("shows min error when trimmed length is below 3", () => {
    expect(getVendorNameOnChangeError("ab")).toBe(MANUFACTURER_VENDOR_NAME_MIN_MSG);
  });

  it("shows max error at 75 characters", () => {
    const long = "a".repeat(75);
    expect(getVendorNameOnChangeError(long)).toBe(MANUFACTURER_VENDOR_NAME_MAX_MSG);
  });

  it("clears error for valid length", () => {
    expect(getVendorNameOnChangeError("Green Pro")).toBeUndefined();
  });
});

describe("submit name validation", () => {
  it("requires manufacturer name", () => {
    expect(getManufacturerNameSubmitError("")).toBe("Manufacturer name is required");
  });

  it("requires vendor name", () => {
    expect(getVendorNameSubmitError("")).toBe("Vendor name is required");
    expect(getVendorNameSubmitError("   ")).toBe("Vendor name is required");
  });
});
