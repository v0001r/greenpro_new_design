import { describe, expect, it } from "vitest";
import axios from "axios";
import {
  getManufacturerVendorEmailErrorFromApi,
  getManufacturerVendorFieldErrorsFromApi,
  getManufacturerVendorPhoneErrorFromApi,
  MANUFACTURER_VENDOR_EMAIL_ALREADY_EXISTS,
  MANUFACTURER_VENDOR_PHONE_ALREADY_EXISTS,
} from "./manufacturerEditEmailValidation";

describe("getManufacturerVendorEmailErrorFromApi", () => {
  it("maps duplicate email API message to field message", () => {
    const err = new axios.AxiosError(
      "Conflict",
      "ERR_BAD_REQUEST",
      undefined,
      undefined,
      {
        status: 409,
        statusText: "Conflict",
        headers: {},
        config: {} as never,
        data: { message: "Vendor email already registered" },
      }
    );
    expect(getManufacturerVendorEmailErrorFromApi(err)).toBe("Vendor email already registered");
  });

  it("maps duplicate phone API message to field message", () => {
    const err = new axios.AxiosError(
      "Conflict",
      "ERR_BAD_REQUEST",
      undefined,
      undefined,
      {
        status: 409,
        statusText: "Conflict",
        headers: {},
        config: {} as never,
        data: { message: "Phone number already exists" },
      }
    );
    expect(getManufacturerVendorPhoneErrorFromApi(err)).toBe(
      MANUFACTURER_VENDOR_PHONE_ALREADY_EXISTS
    );
  });

  it("maps both phone and email when API joins them with a semicolon in one message", () => {
    const err = new axios.AxiosError(
      "Conflict",
      "ERR_BAD_REQUEST",
      undefined,
      undefined,
      {
        status: 409,
        statusText: "Conflict",
        headers: {},
        config: {} as never,
        data: {
          success: false,
          message: "Phone number already exists; This email id is already registered",
        },
      }
    );
    expect(getManufacturerVendorFieldErrorsFromApi(err)).toEqual({
      vendorPhone: "Phone number already exists",
      vendorEmail: "This email id is already registered",
    });
  });

  it("maps both phone and email messages when API returns message array", () => {
    const err = new axios.AxiosError(
      "Conflict",
      "ERR_BAD_REQUEST",
      undefined,
      undefined,
      {
        status: 409,
        statusText: "Conflict",
        headers: {},
        config: {} as never,
        data: {
          success: false,
          error: "Conflict",
          message: ["Phone number already exists", "This email id is already registered"],
        },
      }
    );
    expect(getManufacturerVendorFieldErrorsFromApi(err)).toEqual({
      vendorPhone: "Phone number already exists",
      vendorEmail: "This email id is already registered",
    });
  });

  it("maps Phone number already exists from API message to phone field text", () => {
    const err = new axios.AxiosError(
      "Conflict",
      "ERR_BAD_REQUEST",
      undefined,
      undefined,
      {
        status: 409,
        statusText: "Conflict",
        headers: {},
        config: {} as never,
        data: { success: false, message: "Phone number already exists", error: "Conflict" },
      }
    );
    expect(getManufacturerVendorPhoneErrorFromApi(err)).toBe("Phone number already exists");
    expect(getManufacturerVendorEmailErrorFromApi(err)).toBeUndefined();
  });

  it("does not map duplicate phone message to email field", () => {
    const err = new axios.AxiosError(
      "Conflict",
      "ERR_BAD_REQUEST",
      undefined,
      undefined,
      {
        status: 409,
        statusText: "Conflict",
        headers: {},
        config: {} as never,
        data: { message: "Phone number already exists" },
      }
    );
    expect(getManufacturerVendorEmailErrorFromApi(err)).toBeUndefined();
  });

  it("returns undefined for unrelated errors", () => {
    const err = new axios.AxiosError(
      "Bad Request",
      "ERR_BAD_REQUEST",
      undefined,
      undefined,
      {
        status: 400,
        statusText: "Bad Request",
        headers: {},
        config: {} as never,
        data: { message: "Manufacturer name is required" },
      }
    );
    expect(getManufacturerVendorEmailErrorFromApi(err)).toBeUndefined();
  });
});
