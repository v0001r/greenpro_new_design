import { describe, expect, it } from "vitest";
import axios from "axios";
import {
  buildUrnSiteVisitRequestBody,
  extractPostalCodeFromSiteVisitAddress,
  findUrnSiteVisitPlantOption,
  formatUrnSiteVisitDate,
  getSiteVisitAddressFieldError,
  getSiteVisitConductedByFieldError,
  getSiteVisitFormFieldErrors,
  getSiteVisitNameErrorFromApi,
  isAuditScheduledDateInPast,
  isSiteVisitNameConflictError,
  parseUrnSiteVisitDateDisplayInput,
  parseUrnSiteVisitPlantOptionsResponse,
  todayLocalDateInputValue,
  urnSiteVisitDateToDisplay,
} from "./urnSiteVisits";
import type { UrnSiteVisitInput } from "./urnSiteVisits";

const emptySiteVisitInput = (urnNo = "URN-1"): UrnSiteVisitInput => ({
  urnNo,
  name: "",
  addressLine1: "",
  addressLine2: "",
  city: "",
  state: "",
  country: "",
});

describe("getSiteVisitFormFieldErrors", () => {
  it("returns errors for each empty required location field on add", () => {
    const errors = getSiteVisitFormFieldErrors(emptySiteVisitInput());
    expect(errors.name).toBe("Plant name is required.");
    expect(errors.addressLine1).toBe("Address line 1 is required.");
    expect(errors.city).toBe("City is required.");
    expect(errors.state).toBe("State is required.");
    expect(errors.country).toBe("Country is required.");
  });

  it("returns no errors when all required location fields are filled", () => {
    expect(
      getSiteVisitFormFieldErrors({
        ...emptySiteVisitInput(),
        name: "Plant A",
        addressLine1: "123 Road",
        city: "Mumbai",
        state: "Maharashtra",
        postalCode: "400001",
        country: "India",
      })
    ).toEqual({});
  });

  it("requires audit fields when requireAuditFields is set (edit)", () => {
    const errors = getSiteVisitFormFieldErrors(
      {
        ...emptySiteVisitInput(),
        name: "Plant A",
        addressLine1: "123 Road",
        city: "Mumbai",
        state: "Maharashtra",
        postalCode: "400001",
        country: "India",
      },
      { requireAuditFields: true }
    );
    expect(errors.auditType).toBe("Audit type is required.");
    expect(errors.auditConductedOn).toBe("Audit scheduled on is required.");
    expect(errors.conductedBy).toBe("Conducted by is required.");
  });

  it("requires at least 3 characters for address text fields", () => {
    const input = {
      ...emptySiteVisitInput(),
      name: "Plant A",
      addressLine1: "12",
      city: "Mu",
      state: "Maharashtra",
      country: "India",
    };
    expect(getSiteVisitAddressFieldError("addressLine1", input)).toBe(
      "Address line 1 must be at least 3 characters."
    );
    expect(getSiteVisitAddressFieldError("city", input)).toBe(
      "City must be at least 3 characters."
    );
    expect(getSiteVisitFormFieldErrors(input).addressLine1).toBe(
      "Address line 1 must be at least 3 characters."
    );
  });

  it("allows up to 100 characters for address text fields", () => {
    const input = {
      ...emptySiteVisitInput(),
      addressLine1: "a".repeat(100),
    };
    expect(getSiteVisitAddressFieldError("addressLine1", input)).toBeUndefined();
  });

  it("shows max error on change when more than 100 characters are entered", () => {
    const input = {
      ...emptySiteVisitInput(),
      addressLine1: "a".repeat(101),
    };
    expect(getSiteVisitAddressFieldError("addressLine1", input)).toBe(
      "Only 100 characters are required."
    );
  });

  it("allows empty optional address line 2", () => {
    expect(getSiteVisitAddressFieldError("addressLine2", emptySiteVisitInput())).toBeUndefined();
  });

  it("allows up to 75 characters for city", () => {
    const input = { ...emptySiteVisitInput(), city: "a".repeat(75) };
    expect(getSiteVisitAddressFieldError("city", input)).toBeUndefined();
  });

  it("shows city max error when more than 75 characters are entered", () => {
    const input = { ...emptySiteVisitInput(), city: "a".repeat(76) };
    expect(getSiteVisitAddressFieldError("city", input)).toBe("Only 75 characters are required.");
  });

  it("returns no errors for edit when location and audit fields are filled", () => {
    expect(
      getSiteVisitFormFieldErrors(
        {
          ...emptySiteVisitInput(),
          name: "Plant A",
          addressLine1: "123 Road",
          city: "Mumbai",
          state: "Maharashtra",
          postalCode: "400001",
          country: "India",
          auditType: "ONSITE",
          auditConductedOn: "2026-12-01",
          conductedBy: "GreenPro Auditor",
        },
        { requireAuditFields: true }
      )
    ).toEqual({});
  });

  it("validates conducted by length in edit mode", () => {
    expect(
      getSiteVisitConductedByFieldError(
        { ...emptySiteVisitInput(), conductedBy: "ab" },
        { required: true }
      )
    ).toBe("Conducted by must be at least 3 characters.");
    expect(
      getSiteVisitConductedByFieldError(
        { ...emptySiteVisitInput(), conductedBy: "a".repeat(76) },
        { required: true }
      )
    ).toBe("Only 75 characters are required.");
  });
});

describe("urn site visit date display", () => {
  it("formats API dates as dd-mm-yyyy without timezone drift", () => {
    expect(formatUrnSiteVisitDate("2026-12-01")).toBe("01-12-2026");
    expect(formatUrnSiteVisitDate("2026-12-01T00:00:00.000Z")).toBe("01-12-2026");
    expect(urnSiteVisitDateToDisplay("2026-12-01")).toBe("01-12-2026");
  });

  it("parses dd-mm-yyyy display input to storage format", () => {
    expect(parseUrnSiteVisitDateDisplayInput("01-12-2026")).toBe("2026-12-01");
    expect(parseUrnSiteVisitDateDisplayInput("1-6-2026")).toBe("2026-06-01");
  });
});

describe("site visit save API errors", () => {
  it("maps duplicate plant name conflict to field error", () => {
    const err = {
      isAxiosError: true,
      response: {
        status: 409,
        data: {
          success: false,
          message: "A site visit with this name already exists for this URN",
          error: "Conflict",
        },
      },
    };
    Object.setPrototypeOf(err, axios.AxiosError.prototype);
    expect(isSiteVisitNameConflictError(err)).toBe(true);
    expect(getSiteVisitNameErrorFromApi(err)).toBe(
      "A site visit with this name already exists for this URN"
    );
  });

  it("ignores unrelated API errors", () => {
    expect(getSiteVisitNameErrorFromApi(new Error("network"))).toBeNull();
  });
});

describe("audit scheduled date", () => {
  const ref = new Date(2026, 4, 26); // 2026-05-26 local

  it("todayLocalDateInputValue formats local calendar date", () => {
    expect(todayLocalDateInputValue(ref)).toBe("2026-05-26");
  });

  it("rejects dates before today", () => {
    expect(isAuditScheduledDateInPast("2026-05-25", ref)).toBe(true);
    expect(isAuditScheduledDateInPast("2026-05-26", ref)).toBe(false);
    expect(isAuditScheduledDateInPast("2026-05-27", ref)).toBe(false);
  });

  it("ignores empty or invalid values", () => {
    expect(isAuditScheduledDateInPast("", ref)).toBe(false);
    expect(isAuditScheduledDateInPast("not-a-date", ref)).toBe(false);
  });
});

describe("site visit postal code", () => {
  it("extracts Indian PIN from plant address text", () => {
    expect(
      extractPostalCodeFromSiteVisitAddress("Sunquvarchatiram Kanchipuram 602 106")
    ).toBe("602106");
  });

  it("derives postalCode in create payload when present in address", () => {
    const body = buildUrnSiteVisitRequestBody(
      {
        ...emptySiteVisitInput("URN-20260617114744"),
        name: "Plant A",
        addressLine1: "Sunquvarchatiram Kanchipuram 602 106",
        city: "Hyderabad",
        state: "Telangana",
        country: "India",
      },
      true
    );

    expect(body.postalCode).toBe("602106");
    expect(body.urnNo).toBe("URN-20260617114744");
  });

  it("does not require postal code in form validation", () => {
    const errors = getSiteVisitFormFieldErrors({
      ...emptySiteVisitInput(),
      name: "Plant A",
      addressLine1: "123 Main Street",
      city: "Chennai",
      state: "Tamil Nadu",
      country: "India",
    });
    expect(errors.postalCode).toBeUndefined();
    expect(Object.keys(errors)).toHaveLength(0);
  });
});

describe("findUrnSiteVisitPlantOption", () => {
  const options = parseUrnSiteVisitPlantOptionsResponse({
    data: [{ plantName: "Plant A", plantLocation: "Addr", city: "Mumbai" }],
  });

  it("matches plant names case-insensitively", () => {
    expect(findUrnSiteVisitPlantOption(options, "plant a")?.plantName).toBe("Plant A");
  });

  it("returns null when plant name is blank or unknown", () => {
    expect(findUrnSiteVisitPlantOption(options, "")).toBeNull();
    expect(findUrnSiteVisitPlantOption(options, "Unknown")).toBeNull();
  });
});

describe("parseUrnSiteVisitPlantOptionsResponse", () => {
  it("parses plant options from data array", () => {
    const options = parseUrnSiteVisitPlantOptionsResponse({
      data: [
        {
          plantName: "Plant A",
          label: "Plant A — Mumbai",
          plantLocation: "123 Industrial Area",
          city: "Mumbai",
          stateName: "Maharashtra",
          countryName: "India",
        },
      ],
    });
    expect(options).toHaveLength(1);
    expect(options[0]).toMatchObject({
      plantName: "Plant A",
      label: "Plant A — Mumbai",
      plantLocation: "123 Industrial Area",
      city: "Mumbai",
      stateName: "Maharashtra",
      countryName: "India",
    });
  });

  it("skips rows without plant name", () => {
    expect(
      parseUrnSiteVisitPlantOptionsResponse({
        data: [{ city: "Chennai" }, { plant_name: "South Plant" }],
      })
    ).toEqual([
      expect.objectContaining({
        plantName: "South Plant",
        label: "South Plant",
      }),
    ]);
  });
});
