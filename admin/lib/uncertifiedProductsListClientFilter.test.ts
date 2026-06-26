import { describe, expect, it } from "vitest";
import type { UncertifiedEoi, UncertifiedManufacturer, UncertifiedUrn } from "@/lib/adminProductsList";
import {
  buildUncertifiedProductsExportRows,
  filterAndCountUncertifiedProductsForExport,
} from "@/lib/uncertifiedProductsClientExport";
import {
  ADMIN_PRODUCTS_EXPORT_HEADER_ROW,
} from "@/lib/adminProductsEmptyExport";
import {
  countUncertifiedExportRows,
  filterUncertifiedManufacturersForDisplay,
} from "@/lib/uncertifiedProductsListClientFilter";

function makeEoi(overrides: Partial<UncertifiedEoi> & Pick<UncertifiedEoi, "eoiNumber" | "status">): UncertifiedEoi {
  return {
    id: overrides.eoiNumber,
    productMongoId: "",
    productApiId: "",
    categoryMongoId: "",
    sectorId: "",
    sector: "",
    clientName: "",
    productName: "",
    productDetails: "",
    category: "",
    date: "",
    productStatusCode: null,
    categoryEditable: true,
    categoryChangeBlockReason: null,
    urnWorkflowStatus: null,
    phone: "",
    email: "",
    location: "",
    state: "",
    city: "",
    validTill: "",
    productImage: "",
    ...overrides,
  };
}

function makeUrn(overrides: Partial<UncertifiedUrn> & Pick<UncertifiedUrn, "urn">): UncertifiedUrn {
  return {
    createdDate: "01 Jan 2024",
    createdDateIso: "2024-01-15T00:00:00.000Z",
    status: "Pending",
    urnStatusCode: null,
    totalEoi: overrides.eois?.length ?? 0,
    eois: [],
    ...overrides,
  };
}

function makeManufacturer(
  name: string,
  urns: UncertifiedUrn[]
): UncertifiedManufacturer {
  const totalEois = urns.reduce((sum, u) => sum + u.eois.length, 0);
  return {
    id: name,
    name,
    urns,
    totalUrns: urns.length,
    totalEois,
  };
}

const baseFilterInput = {
  statusFilter: [] as ("Pending" | "Submitted")[],
  fromDate: "",
  toDate: "",
  search: "",
  categoryFilterIds: [] as string[],
  sectorFilterIds: [] as string[],
  stateFilterText: "",
  cityFilterText: "",
  filterCategoryOptions: [{ value: "cat1", label: "Flooring" }],
  sectorFilterOptions: [{ value: "sec1", label: "Construction" }],
};

describe("filterUncertifiedManufacturersForDisplay", () => {
  const manufacturers = [
    makeManufacturer("Acme Corp", [
      makeUrn({
        urn: "URN-1",
        eois: [
          makeEoi({ eoiNumber: "EOI-1", status: "Pending", categoryMongoId: "cat1", category: "Flooring" }),
          makeEoi({ eoiNumber: "EOI-2", status: "Submitted", category: "Other" }),
        ],
      }),
      makeUrn({
        urn: "URN-2",
        createdDateIso: "2023-06-01T00:00:00.000Z",
        eois: [makeEoi({ eoiNumber: "EOI-3", status: "Pending", state: "Karnataka", city: "Bengaluru" })],
      }),
    ]),
  ];

  it("keeps only Pending EOIs when Pending status filter is selected", () => {
    const filtered = filterUncertifiedManufacturersForDisplay(manufacturers, {
      ...baseFilterInput,
      statusFilter: ["Pending"],
    });
    expect(filtered).toHaveLength(1);
    expect(filtered[0].urns).toHaveLength(2);
    expect(filtered[0].urns[0].eois.map((e) => e.eoiNumber)).toEqual(["EOI-1"]);
    expect(filtered[0].urns[1].eois.map((e) => e.eoiNumber)).toEqual(["EOI-3"]);
  });

  it("filters by category facet", () => {
    const filtered = filterUncertifiedManufacturersForDisplay(manufacturers, {
      ...baseFilterInput,
      categoryFilterIds: ["cat1"],
    });
    expect(countUncertifiedExportRows(filtered)).toBe(1);
    expect(filtered[0].urns[0].eois[0].eoiNumber).toBe("EOI-1");
  });

  it("filters URNs by created date range", () => {
    const filtered = filterUncertifiedManufacturersForDisplay(manufacturers, {
      ...baseFilterInput,
      fromDate: "2024-01-01",
      toDate: "2024-12-31",
    });
    expect(filtered[0].urns.map((u) => u.urn)).toEqual(["URN-1"]);
  });

  it("narrows EOIs by search when manufacturer and URN do not match", () => {
    const withNamedEoi = [
      makeManufacturer("Acme Corp", [
        makeUrn({
          urn: "URN-2",
          eois: [
            makeEoi({ eoiNumber: "EOI-3", status: "Pending", productName: "Green Tile" }),
            makeEoi({ eoiNumber: "EOI-4", status: "Pending", productName: "Other Product" }),
          ],
        }),
      ]),
    ];
    const filtered = filterUncertifiedManufacturersForDisplay(withNamedEoi, {
      ...baseFilterInput,
      search: "green tile",
    });
    expect(countUncertifiedExportRows(filtered)).toBe(1);
    expect(filtered[0].urns[0].eois[0].eoiNumber).toBe("EOI-3");
  });
});

describe("uncertifiedProductsClientExport", () => {
  it("builds export rows with header matching admin products export", () => {
    const manufacturers = [
      makeManufacturer("Acme", [
        makeUrn({
          urn: "URN-9",
          eois: [
            makeEoi({
              eoiNumber: "EOI-9",
              status: "Pending",
              productName: "Tile",
              category: "Flooring",
              date: "01 Jan 2024",
            }),
          ],
        }),
      ]),
    ];
    const rows = buildUncertifiedProductsExportRows(manufacturers);
    expect(rows[0]).toEqual(Array.from(ADMIN_PRODUCTS_EXPORT_HEADER_ROW));
    expect(rows[1]).toEqual([
      "URN-9",
      "EOI-9",
      "Tile",
      "Flooring",
      "Acme",
      "Pending",
    ]);
  });

  it("filterAndCountUncertifiedProductsForExport applies the same filters as the table", () => {
    const manufacturers = [
      makeManufacturer("Acme", [
        makeUrn({
          urn: "URN-1",
          eois: [
            makeEoi({ eoiNumber: "EOI-1", status: "Pending" }),
            makeEoi({ eoiNumber: "EOI-2", status: "Submitted" }),
          ],
        }),
      ]),
    ];
    const result = filterAndCountUncertifiedProductsForExport(manufacturers, {
      ...baseFilterInput,
      statusFilter: ["Submitted"],
    });
    expect(result.rowCount).toBe(1);
    expect(result.manufacturers[0].urns[0].eois[0].eoiNumber).toBe("EOI-2");
  });
});
