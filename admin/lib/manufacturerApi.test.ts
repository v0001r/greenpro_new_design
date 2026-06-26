import { describe, expect, it } from "vitest";
import {
  buildManufacturerStatusQuery,
  compareManufacturersByVerifiedRecency,
  filterManufacturersByStatus,
  isManufacturerEligibleForUnverifiedAdminQueue,
  isManufacturerVendorActive,
  manufacturerMatchesListSearchBar,
  sortManufacturersByVerifiedRecency,
  vendorStatusFromStatusQuery,
} from "./manufacturerApi";
import type { ManufacturerRecord } from "./manufacturerApi";

describe("buildManufacturerStatusQuery", () => {
  it("omits status when none or both selected", () => {
    expect(buildManufacturerStatusQuery([])).toBeUndefined();
    expect(buildManufacturerStatusQuery(["active", "inactive"])).toBeUndefined();
  });

  it("returns single status when one selected", () => {
    expect(buildManufacturerStatusQuery(["active"])).toBe("active");
    expect(buildManufacturerStatusQuery(["inactive"])).toBe("inactive");
  });
});

describe("vendorStatusFromStatusQuery", () => {
  it("maps active/inactive to vendor_status", () => {
    expect(vendorStatusFromStatusQuery("active")).toBe(1);
    expect(vendorStatusFromStatusQuery("inactive")).toBe(0);
    expect(vendorStatusFromStatusQuery(undefined)).toBeUndefined();
  });
});

describe("isManufacturerEligibleForUnverifiedAdminQueue", () => {
  const base = { _id: "1", manufacturerName: "A", manufacturerStatus: 0 as const };

  it("excludes explicit false (email not verified)", () => {
    expect(isManufacturerEligibleForUnverifiedAdminQueue({ ...base, vendorPortalEmailVerified: false })).toBe(
      false
    );
  });

  it("includes true, undefined, or missing flag (legacy API)", () => {
    expect(isManufacturerEligibleForUnverifiedAdminQueue({ ...base, vendorPortalEmailVerified: true })).toBe(
      true
    );
    expect(isManufacturerEligibleForUnverifiedAdminQueue({ ...base })).toBe(true);
  });
});

describe("filterManufacturersByStatus", () => {
  const rows = [
    {
      _id: "1",
      manufacturerName: "A",
      manufacturerStatus: 1 as const,
      vendor_status: 1 as const,
    },
    {
      _id: "2",
      manufacturerName: "B",
      manufacturerStatus: 1 as const,
      vendor_status: 0 as const,
    },
  ];

  it("keeps only inactive rows when filtered", () => {
    const out = filterManufacturersByStatus(rows, "inactive");
    expect(out).toHaveLength(1);
    expect(out[0]._id).toBe("2");
  });
});

describe("isManufacturerVendorActive", () => {
  it("prefers statusToggle On/Off", () => {
    expect(
      isManufacturerVendorActive({
        _id: "1",
        manufacturerName: "A",
        manufacturerStatus: 1,
        statusToggle: "On",
        vendor_status: 0,
      })
    ).toBe(true);
    expect(
      isManufacturerVendorActive({
        _id: "1",
        manufacturerName: "A",
        manufacturerStatus: 1,
        statusToggle: "Off",
        vendor_status: 1,
      })
    ).toBe(false);
  });

  it("falls back to vendor_status (1 active, 0/2 inactive)", () => {
    expect(
      isManufacturerVendorActive({
        _id: "1",
        manufacturerName: "A",
        manufacturerStatus: 1,
        vendor_status: 1,
      })
    ).toBe(true);
    expect(
      isManufacturerVendorActive({
        _id: "1",
        manufacturerName: "A",
        manufacturerStatus: 1,
        vendor_status: 0,
      })
    ).toBe(false);
    expect(
      isManufacturerVendorActive({
        _id: "1",
        manufacturerName: "A",
        manufacturerStatus: 1,
        vendor_status: 2,
      })
    ).toBe(false);
  });
});

describe("sortManufacturersByVerifiedRecency", () => {
  const row = (id: string, updatedAt?: string, createdAt?: string): ManufacturerRecord => ({
    _id: id,
    manufacturerName: id,
    manufacturerStatus: 1,
    updatedAt,
    createdAt,
  });

  it("orders by updatedAt descending (newly verified on top)", () => {
    const sorted = sortManufacturersByVerifiedRecency([
      row("old", "2024-01-01T00:00:00.000Z"),
      row("new", "2026-05-19T10:00:00.000Z"),
      row("mid", "2025-06-01T00:00:00.000Z"),
    ]);
    expect(sorted.map((r) => r._id)).toEqual(["new", "mid", "old"]);
  });

  it("falls back to createdAt when updatedAt is missing", () => {
    expect(
      compareManufacturersByVerifiedRecency(
        row("older", undefined, "2024-01-01T00:00:00.000Z"),
        row("newer", undefined, "2026-01-01T00:00:00.000Z")
      )
    ).toBeGreaterThan(0);
  });
});

describe("manufacturerMatchesListSearchBar", () => {
  const base: ManufacturerRecord = {
    _id: "1",
    manufacturerName: "GreenCOMiraki",
    manufacturerStatus: 1,
    gpInternalId: "GPMC-031",
    vendor_email: "prabhasmr@yopmail.com",
    vendor_phone: "9876543210",
  };

  it("matches email substring", () => {
    expect(manufacturerMatchesListSearchBar(base, "prabhas")).toBe(true);
  });

  it("rejects when needle only appears in non-listed vendor fields", () => {
    expect(
      manufacturerMatchesListSearchBar(
        { ...base, vendor_name: "naveen hidden" },
        "naveen"
      )
    ).toBe(false);
  });

  it("matches manufacturer name", () => {
    expect(manufacturerMatchesListSearchBar(base, "green")).toBe(true);
  });

  it("matches national phone digits when stored with country code", () => {
    expect(
      manufacturerMatchesListSearchBar(
        { ...base, vendor_phone: "+919876543210" },
        "9876543210"
      )
    ).toBe(true);
  });

  it("matches _id substring", () => {
    expect(
      manufacturerMatchesListSearchBar(
        { ...base, _id: "507f1f77bcf86cd799439011" },
        "799439011"
      )
    ).toBe(true);
  });

  it("empty needle matches all", () => {
    expect(manufacturerMatchesListSearchBar(base, "   ")).toBe(true);
  });
});
