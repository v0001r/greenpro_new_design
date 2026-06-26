import { describe, expect, it } from "vitest";
import {
  matchesProductNameChangeRequestSearch,
  normalizeProductRequestSearchText,
  type ProductNameChangeRequestRow,
} from "@/lib/productNameChangeRequests";

const longNameRow: ProductNameChangeRequestRow = {
  requestId: "req-1",
  urnNo: "URN-20260602063659",
  eoiNo: "GPMC031031",
  currentName: "12 DOOR INDUSTRIAL LOKER SIZE-915W480 D 1980 H Demo Naveen QA",
  requestedName: "12 DOOR INDUSTRIAL LOKER SIZE-915W480 D 1980 H Demo Naveen QA Updated",
  reason: "Typo fix",
  status: "pending",
  createdDate: "2026-06-02",
  adminRemarks: "",
};

describe("product name change request search", () => {
  it("matches full long current product names", () => {
    expect(
      matchesProductNameChangeRequestSearch(
        longNameRow,
        "12 DOOR INDUSTRIAL LOKER SIZE-915W480 D 1980 H Demo Naveen QA"
      )
    ).toBe(true);
  });

  it("matches partial current product names", () => {
    expect(matchesProductNameChangeRequestSearch(longNameRow, "INDUSTRIAL LOKER")).toBe(true);
    expect(matchesProductNameChangeRequestSearch(longNameRow, "Demo Naveen")).toBe(true);
    expect(matchesProductNameChangeRequestSearch(longNameRow, "915W480")).toBe(true);
  });

  it("matches requested product names and urn", () => {
    expect(matchesProductNameChangeRequestSearch(longNameRow, "Updated")).toBe(true);
    expect(matchesProductNameChangeRequestSearch(longNameRow, "URN-20260602063659")).toBe(true);
    expect(matchesProductNameChangeRequestSearch(longNameRow, "GPMC031031")).toBe(true);
  });

  it("normalizes extra whitespace in search input", () => {
    expect(
      matchesProductNameChangeRequestSearch(
        longNameRow,
        "12  DOOR   INDUSTRIAL   LOKER"
      )
    ).toBe(true);
  });

  it("does not match reason or status", () => {
    expect(matchesProductNameChangeRequestSearch(longNameRow, "Typo fix")).toBe(false);
    expect(matchesProductNameChangeRequestSearch(longNameRow, "pending")).toBe(false);
  });

  it("collapses repeated spaces in stored values", () => {
    const row = {
      ...longNameRow,
      currentName: "12  DOOR  INDUSTRIAL  LOKER",
    };
    expect(normalizeProductRequestSearchText(row.currentName)).toBe("12 door industrial loker");
    expect(matchesProductNameChangeRequestSearch(row, "door industrial")).toBe(true);
  });

  it("matches multi-word queries when words are not adjacent", () => {
    expect(matchesProductNameChangeRequestSearch(longNameRow, "Naveen LOKER 1980")).toBe(true);
  });
});
