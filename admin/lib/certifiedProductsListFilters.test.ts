import { describe, expect, it } from "vitest";
import {
  buildCertifiedListPayload,
  filterManufacturersByCertifiedValidTillDate,
} from "./certifiedProductsListFilters";

describe("buildCertifiedListPayload", () => {
  it("sends camelCase geography filters only", () => {
    const payload = buildCertifiedListPayload(
      {
        categoryIds: [],
        countryId: "507f1f77bcf86cd799439010",
        state: "Maharashtra",
        city: "Mumbai",
        manufacturerIds: [],
        validTillDate: "",
      },
      1,
      10,
      "widget"
    );

    expect(payload.countryId).toBe("507f1f77bcf86cd799439010");
    expect(payload.country_id).toBe("507f1f77bcf86cd799439010");
    expect(payload.state).toBe("Maharashtra");
    expect(payload.state_name).toBe("Maharashtra");
    expect(payload.stateIds).toBeUndefined();
    expect(payload.state_ids).toBeUndefined();
    expect(payload.city).toBe("Mumbai");
    expect(payload.city_name).toBe("Mumbai");
    expect(payload.search).toBe("widget");
    expect(payload.stateNames).toBeUndefined();
  });

  it("sends validTill month/year with snake_case mirrors", () => {
    const payload = buildCertifiedListPayload(
      {
        categoryIds: [],
        countryId: "",
        state: "",
        city: "",
        manufacturerIds: [],
        validTillDate: "2027-12",
      },
      1,
      10
    );

    expect(payload.validTillDate).toBe("2027-12");
    expect(payload.validtillDate).toBe("2027-12");
    expect(payload.validTill).toBe("2027-12");
    expect(payload.valid_till_date).toBe("2027-12");
    expect(payload.validtill_date).toBe("2027-12");
    expect(payload.validTillYear).toBe("2027");
    expect(payload.validTillMonth).toBe("12");
    expect(payload.valid_till_year).toBe("2027");
    expect(payload.valid_till_month).toBe("12");
  });

  it("normalizes legacy full-date filter values to month/year", () => {
    const payload = buildCertifiedListPayload(
      {
        categoryIds: [],
        countryId: "",
        state: "",
        city: "",
        manufacturerIds: [],
        validTillDate: "2027-12-31",
      },
      1,
      10
    );

    expect(payload.validTillDate).toBe("2027-12");
  });
});

describe("filterManufacturersByCertifiedValidTillDate", () => {
  it("keeps only EOIs whose valid till matches the filter month and year", () => {
    const manufacturers = [
      {
        id: "m1",
        name: "Acme",
        totalUrns: 1,
        totalEois: 2,
        urns: [
          {
            urn: "URN-1",
            createdDate: "01-01-2024",
            createdDateIso: "2024-01-01T00:00:00.000Z",
            status: "Certified" as const,
            urnStatusCode: 2,
            totalEoi: 2,
            eois: [
              {
                id: "e1",
                productMongoId: "p1",
                productApiId: "p1",
                categoryMongoId: "",
                sectorId: "",
                sector: "",
                eoiNumber: "EOI-1",
                clientName: "Acme",
                productName: "A",
                productDetails: "",
                category: "Cat",
                date: "01-01-2024",
                status: "Certified" as const,
                categoryEditable: true,
                phone: "",
                email: "",
                location: "",
                state: "",
                city: "",
                validTill: "2027-12-31T00:00:00.000Z",
              },
              {
                id: "e2",
                productMongoId: "p2",
                productApiId: "p2",
                categoryMongoId: "",
                sectorId: "",
                sector: "",
                eoiNumber: "EOI-2",
                clientName: "Acme",
                productName: "B",
                productDetails: "",
                category: "Cat",
                date: "01-01-2024",
                status: "Certified" as const,
                categoryEditable: true,
                phone: "",
                email: "",
                location: "",
                state: "",
                city: "",
                validTill: "03-12-2027",
              },
              {
                id: "e3",
                productMongoId: "p3",
                productApiId: "p3",
                categoryMongoId: "",
                sectorId: "",
                sector: "",
                eoiNumber: "EOI-3",
                clientName: "Acme",
                productName: "C",
                productDetails: "",
                category: "Cat",
                date: "01-01-2024",
                status: "Certified" as const,
                categoryEditable: true,
                phone: "",
                email: "",
                location: "",
                state: "",
                city: "",
                validTill: "31-12-2028",
              },
            ],
          },
        ],
      },
    ];

    const filtered = filterManufacturersByCertifiedValidTillDate(manufacturers, "2027-12");
    expect(filtered).toHaveLength(1);
    expect(filtered[0]?.urns[0]?.eois).toHaveLength(2);
    expect(filtered[0]?.urns[0]?.eois.map((e) => e.eoiNumber)).toEqual(["EOI-1", "EOI-2"]);
  });
});
