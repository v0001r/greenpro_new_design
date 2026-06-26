import { describe, expect, it } from "vitest";
import {
  findEoiInManufacturers,
  groupUrnsByManufacturer,
  normalizeManufacturersList,
  normalizeEoiStatusFromApi,
  normalizeUrnStatusFromApi,
  applyExpiredListStatusLabels,
  parseAdminProductsListResponse,
  parseUrnExpandKey,
  stableUrnListRowKey,
  urnExpandKey,
  type UncertifiedManufacturer,
} from "@/lib/adminProductsList";

const sampleEoi = {
  _id: "507f1f77bcf86cd799439011",
  eoiNo: "EOI-001",
  productName: "Widget",
  productDetails: "Details",
  categoryName: "Cat A",
  manufacturerName: "Acme Corp",
  createdDate: "2024-06-15T00:00:00.000Z",
  statusLabel: "Pending" as const,
};

const sampleUrn = {
  urnNo: "URN-100",
  createdDate: "2024-06-10T00:00:00.000Z",
  urnStatus: "Pending" as const,
  totalEoi: 1,
  eois: [sampleEoi],
};

describe("adminProductsList", () => {
  describe("normalizeEoiStatusFromApi", () => {
    it("maps statusLabel Submitted to Submitted", () => {
      expect(normalizeEoiStatusFromApi({ statusLabel: "Submitted" })).toBe("Submitted");
    });

    it("maps productStatus 1 to Submitted when label missing", () => {
      expect(normalizeEoiStatusFromApi({ productStatus: 1 })).toBe("Submitted");
    });
  });

  describe("normalizeUrnStatusFromApi", () => {
    it("maps Submitted to Active for UI and Submitted filter chip", () => {
      expect(normalizeUrnStatusFromApi("Submitted")).toBe("Active");
      expect(normalizeUrnStatusFromApi("SUBMITTED")).toBe("Active");
    });

    it("preserves known URN status strings", () => {
      expect(normalizeUrnStatusFromApi("Pending")).toBe("Pending");
      expect(normalizeUrnStatusFromApi("Active")).toBe("Active");
      expect(normalizeUrnStatusFromApi("Inactive")).toBe("Inactive");
    });
  });

  describe("stableUrnListRowKey", () => {
    it("uses index fallback when urn is missing or placeholder", () => {
      expect(stableUrnListRowKey("-", 0)).toBe("urn-row-0");
      expect(stableUrnListRowKey("-", 1)).toBe("urn-row-1");
      expect(stableUrnListRowKey("URN-1", 0)).toBe("urn-URN-1");
    });
  });

  describe("urnExpandKey / parseUrnExpandKey", () => {
    it("builds stable composite keys for accordion state", () => {
      expect(urnExpandKey("mfr-1", "URN-100")).toBe("mfr-1::URN-100");
    });

    it("uses fallbacks when manufacturer id or urn is blank", () => {
      expect(urnExpandKey("", "")).toBe("unknown-mfr::unknown-urn");
    });

    it("parses expand keys back to manufacturer and urn", () => {
      expect(parseUrnExpandKey("mfr-1::URN-100")).toEqual({
        manufacturerId: "mfr-1",
        urn: "URN-100",
      });
    });

    it("returns null for malformed expand keys", () => {
      expect(parseUrnExpandKey("no-separator")).toBeNull();
      expect(parseUrnExpandKey("::only-urn")).toBeNull();
    });
  });

  describe("parseAdminProductsListResponse", () => {
    it("maps EOI statusLabel Submitted to EOI status Submitted", () => {
      const result = parseAdminProductsListResponse({
        success: true,
        data: [
          {
            manufacturer_id: "m1",
            manufacturer_name: "Acme Corp",
            total_urns: 1,
            total_eois: 1,
            urns: [
              {
                urnNo: "URN-Y",
                createdDate: "2024-06-10T00:00:00.000Z",
                urnStatus: "Pending",
                totalEoi: 1,
                eois: [
                  {
                    _id: "507f1f77bcf86cd799439011",
                    eoiNo: "EOI-001",
                    productName: "Widget",
                    productDetails: "Details",
                    categoryName: "Cat A",
                    manufacturerName: "Acme Corp",
                    createdDate: "2024-06-15T00:00:00.000Z",
                    statusLabel: "Submitted",
                  },
                ],
              },
            ],
          },
        ],
        total: 1,
        page: 1,
        limit: 10,
      });
      expect(result.manufacturers[0]?.urns[0]?.eois[0]?.status).toBe("Submitted");
    });

    it("maps urnStatus Submitted to Active in grouped list", () => {
      const result = parseAdminProductsListResponse({
        success: true,
        data: [
          {
            manufacturer_id: "m1",
            manufacturer_name: "Acme Corp",
            total_urns: 1,
            total_eois: 1,
            urns: [
              {
                urnNo: "URN-X",
                createdDate: "2024-06-10T00:00:00.000Z",
                urnStatus: "Submitted",
                totalEoi: 1,
                eois: [sampleEoi],
              },
            ],
          },
        ],
        total: 1,
        page: 1,
        limit: 10,
      });
      expect(result.manufacturers[0]?.urns[0]?.status).toBe("Active");
    });

    it("parses manufacturer-grouped API shape", () => {
      const result = parseAdminProductsListResponse({
        success: true,
        data: [
          {
            manufacturer_id: "m1",
            manufacturer_name: "Acme Corp",
            total_urns: 1,
            total_eois: 1,
            urns: [sampleUrn],
          },
        ],
        total: 1,
        page: 1,
        limit: 10,
      });

      expect(result.groupedByManufacturer).toBe(true);
      expect(result.manufacturers).toHaveLength(1);
      expect(result.manufacturers[0]?.name).toBe("Acme Corp");
      expect(result.manufacturers[0]?.urns[0]?.urn).toBe("URN-100");
      expect(result.manufacturers[0]?.urns[0]?.eois[0]?.eoiNumber).toBe("EOI-001");
      expect(result.manufacturers[0]?.urns[0]?.eois[0]?.productMongoId).toBe("507f1f77bcf86cd799439011");
    });

    it("parses categoryMongoId from categoryId when present", () => {
      const result = parseAdminProductsListResponse({
        success: true,
        data: [
          {
            manufacturer_id: "m1",
            manufacturer_name: "Acme Corp",
            total_urns: 1,
            total_eois: 1,
            urns: [
              {
                urnNo: "URN-100",
                createdDate: "2024-06-10T00:00:00.000Z",
                urnStatus: "Pending" as const,
                totalEoi: 1,
                eois: [
                  {
                    _id: "507f1f77bcf86cd799439011",
                    eoiNo: "EOI-001",
                    productName: "Widget",
                    productDetails: "Details",
                    categoryName: "Glass",
                    categoryId: "507f1f77bcf86cd799439099",
                    manufacturerName: "Acme Corp",
                    createdDate: "2024-06-15T00:00:00.000Z",
                    statusLabel: "Pending" as const,
                  },
                ],
              },
            ],
          },
        ],
        total: 1,
        page: 1,
        limit: 10,
      });
      expect(result.manufacturers[0]?.urns[0]?.eois[0]?.categoryMongoId).toBe("507f1f77bcf86cd799439099");
    });

    it("parses legacy URN-only list and groups by manufacturer name", () => {
      const result = parseAdminProductsListResponse({
        data: [sampleUrn],
        total: 1,
      });

      expect(result.groupedByManufacturer).toBe(false);
      expect(result.manufacturers).toHaveLength(1);
      expect(result.manufacturers[0]?.name).toBe("Acme Corp");
      expect(result.manufacturers[0]?.urns[0]?.eois[0]?.clientName).toBe("Acme Corp");
    });

    it("returns empty manufacturers for empty data", () => {
      const result = parseAdminProductsListResponse({ data: [], total: 0 });
      expect(result.manufacturers).toEqual([]);
      expect(result.total).toBe(0);
    });
  });

  describe("normalizeManufacturersList", () => {
    it("assigns stable manufacturer ids when API sends empty manufacturer_id", () => {
      const input: UncertifiedManufacturer[] = [
        {
          id: "",
          name: "Acme Corp",
          totalUrns: 1,
          totalEois: 1,
          urns: [
            {
              urn: "URN-A",
              createdDate: "-",
              createdDateIso: "",
              status: "Pending",
              totalEoi: 1,
              eois: [
                {
                  id: "",
                  productMongoId: "",
                  productApiId: "",
                  categoryMongoId: "",
                  sectorId: "",
                  sector: "",
                  eoiNumber: "EOI-9",
                  clientName: "Acme",
                  productName: "P",
                  productDetails: "",
                  category: "C",
                  date: "-",
                  status: "Pending",
                  phone: "",
                  email: "",
                  location: "",
                  state: "",
                  city: "",
                },
              ],
            },
          ],
        },
      ];

      const out = normalizeManufacturersList(input);
      expect(out[0]?.id).toMatch(/^mfr-acme-corp-/);
      expect(out[0]?.urns[0]?.eois[0]?.productMongoId).toBe("");
      expect(out[0]?.urns[0]?.eois[0]?.id).toMatch(/^eoi-EOI-9-/);
    });

    it("deduplicates duplicate manufacturer ids", () => {
      const input: UncertifiedManufacturer[] = [
        {
          id: "dup",
          name: "A",
          totalUrns: 0,
          totalEois: 0,
          urns: [],
        },
        {
          id: "dup",
          name: "B",
          totalUrns: 0,
          totalEois: 0,
          urns: [],
        },
      ];
      const out = normalizeManufacturersList(input);
      expect(out[0]?.id).toBe("dup");
      expect(out[1]?.id).toBe("dup-1");
    });
  });

  describe("applyExpiredListStatusLabels", () => {
    it("forces Expired on URNs and EOIs when list tab is expired", () => {
      const { manufacturers } = parseAdminProductsListResponse({
        data: [
          {
            manufacturer_id: "m1",
            manufacturer_name: "PKR pvt ltd",
            urns: [
              {
                urnNo: "URN-20260428123027",
                createdDate: "2026-04-28T00:00:00.000Z",
                urnStatus: "Certified",
                totalEoi: 1,
                eois: [
                  {
                    eoiNo: "EOI-1",
                    productName: "Product",
                    productStatus: 2,
                    statusLabel: "Certified",
                  },
                ],
              },
            ],
          },
        ],
        total: 1,
      });
      const adjusted = applyExpiredListStatusLabels(manufacturers);
      expect(adjusted[0]?.urns[0]?.status).toBe("Expired");
      expect(adjusted[0]?.urns[0]?.eois[0]?.status).toBe("Expired");
    });
  });

  describe("groupUrnsByManufacturer", () => {
    it("groups multiple URNs under the same manufacturer slug", () => {
      const urnRow = parseAdminProductsListResponse({ data: [sampleUrn] }).manufacturers[0]!.urns[0]!;
      const secondUrn = { ...urnRow, urn: "URN-101" };
      const grouped = groupUrnsByManufacturer([urnRow, secondUrn]);
      expect(grouped).toHaveLength(1);
      expect(grouped[0]?.totalUrns).toBe(2);
      expect(grouped[0]?.totalEois).toBe(2);
    });
  });

  describe("findEoiInManufacturers", () => {
    it("finds an EOI by manufacturer id, urn, and eoi id", () => {
      const { manufacturers } = parseAdminProductsListResponse({
        data: [
          {
            manufacturer_id: "m1",
            manufacturer_name: "Acme",
            urns: [sampleUrn],
          },
        ],
      });
      const mfr = manufacturers[0]!;
      const urn = mfr.urns[0]!;
      const eoi = urn.eois[0]!;
      expect(findEoiInManufacturers(manufacturers, mfr.id, urn.urn, eoi.id)?.eoiNumber).toBe("EOI-001");
    });
  });
});
