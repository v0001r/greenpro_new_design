import { describe, expect, it } from "vitest";
import {
  PRODUCT_STATUS_CERTIFIED,
  URN_RENEWAL_STATUS_MIN,
  URN_SUBMIT_FINAL_REVIEW_STATUS,
  computeAddedRawMaterialStepIds,
  computePreservedRawMaterialStepIds,
  computePurgedRawMaterialStepIds,
  canAdminChangeProductCategory,
  getAdminCategoryChangeBlockReason,
  isAdminCategoryChangeApiErrorMessage,
  isEoiCategoryChanged,
  parseCategoryChangeFromUpdateResponse,
  parseEoiCategoryFieldsFromApi,
  parseVisibleRawMaterialSteps,
  patchManufacturersAfterUrnCategorySync,
} from "@/lib/productCategoryChange";
import type { UncertifiedManufacturer } from "@/lib/adminProductsList";

const baseEoi = {
  id: "eoi-1",
  productMongoId: "507f1f77bcf86cd799439011",
  productApiId: "507f1f77bcf86cd799439011",
  categoryMongoId: "cat-a",
  sectorId: "",
  sector: "",
  eoiNumber: "EOI-1",
  clientName: "Acme",
  productName: "Widget",
  productDetails: "Desc",
  category: "Category A",
  date: "01-01-2024",
  status: "Pending" as const,
  productStatusCode: 0,
  categoryEditable: true,
  categoryChangeBlockReason: null,
  urnWorkflowStatus: 3,
  phone: "",
  email: "",
  location: "",
  state: "",
  city: "",
  validTill: "",
  productImage: "",
};

const manufacturers: UncertifiedManufacturer[] = [
  {
    id: "mfr-1",
    name: "Acme",
    totalUrns: 1,
    totalEois: 2,
    urns: [
      {
        urn: "URN-1",
        createdDate: "01-01-2024",
        createdDateIso: "2024-01-01",
        status: "Pending",
        urnStatusCode: 3,
        totalEoi: 2,
        eois: [
          baseEoi,
          { ...baseEoi, id: "eoi-2", productMongoId: "507f1f77bcf86cd799439012", eoiNumber: "EOI-2" },
        ],
      },
    ],
  },
];

describe("productCategoryChange", () => {
  describe("workflow guards", () => {
    it("blocks certified products", () => {
      expect(
        getAdminCategoryChangeBlockReason({
          productStatusCode: PRODUCT_STATUS_CERTIFIED,
          urnStatusCode: 3,
        })
      ).toMatch(/certified/i);
      expect(
        canAdminChangeProductCategory({
          productStatusCode: PRODUCT_STATUS_CERTIFIED,
          urnStatusCode: 3,
        })
      ).toBe(false);
    });

    it("blocks after final review submission", () => {
      expect(
        getAdminCategoryChangeBlockReason({
          productStatusCode: 1,
          urnStatusCode: URN_SUBMIT_FINAL_REVIEW_STATUS,
        })
      ).toMatch(/final submit/i);
    });

    it("blocks renewal workflow", () => {
      expect(
        getAdminCategoryChangeBlockReason({
          productStatusCode: 1,
          urnStatusCode: URN_RENEWAL_STATUS_MIN,
        })
      ).toMatch(/renewal/i);
    });

    it("allows change before final review", () => {
      expect(
        canAdminChangeProductCategory({
          productStatusCode: 1,
          urnStatusCode: URN_SUBMIT_FINAL_REVIEW_STATUS - 1,
        })
      ).toBe(true);
    });
  });

  describe("parseEoiCategoryFieldsFromApi", () => {
    it("uses API categoryEditable when provided", () => {
      expect(
        parseEoiCategoryFieldsFromApi(
          { categoryEditable: false, categoryChangeBlockReason: "Locked" },
          3
        ).categoryEditable
      ).toBe(false);
    });
  });

  describe("parseCategoryChangeFromUpdateResponse", () => {
    it("parses category sync metadata", () => {
      const parsed = parseCategoryChangeFromUpdateResponse({
        data: {
          categoryChange: {
            changed: true,
            categorySyncedAcrossUrn: true,
            syncedEoiCount: 3,
            visibleRawMaterialSteps: [1, 2],
            listRefreshRequired: true,
          },
        },
      });
      expect(parsed?.categorySyncedAcrossUrn).toBe(true);
      expect(parsed?.syncedEoiCount).toBe(3);
      expect(parsed?.visibleRawMaterialSteps).toEqual([1, 2]);
    });
  });

  describe("parseVisibleRawMaterialSteps", () => {
    it("parses CSV and defaults to all steps", () => {
      expect(parseVisibleRawMaterialSteps("1,2")).toEqual([1, 2]);
      expect(parseVisibleRawMaterialSteps(undefined)).toHaveLength(15);
    });
  });

  describe("raw material step merge on category change", () => {
    it("purges only steps removed when category contracts", () => {
      expect(computePurgedRawMaterialStepIds("1,2,3,4,5", "1,2")).toEqual([3, 4, 5]);
    });

    it("keeps overlapping steps when category expands", () => {
      expect(computePurgedRawMaterialStepIds("1,2,3", "1,2,3,4,5")).toEqual([]);
      expect(computePreservedRawMaterialStepIds("1,2,3", "1,2,3,4,5")).toEqual([1, 2, 3]);
      expect(computeAddedRawMaterialStepIds("1,2,3", "1,2,3,4,5")).toEqual([4, 5]);
    });
  });

  describe("isEoiCategoryChanged", () => {
    it("detects id changes", () => {
      expect(isEoiCategoryChanged("a", "b")).toBe(true);
      expect(isEoiCategoryChanged("a", "a")).toBe(false);
    });
  });

  describe("patchManufacturersAfterUrnCategorySync", () => {
    it("updates all EOIs on the URN when categorySyncedAcrossUrn", () => {
      const next = patchManufacturersAfterUrnCategorySync(manufacturers, {
        urnNo: "URN-1",
        categoryMongoId: "cat-b",
        categoryLabel: "Category B",
        editedProductMongoId: baseEoi.productMongoId,
        productName: "Widget 2",
        productDetails: "New desc",
        categorySyncedAcrossUrn: true,
      });
      expect(next[0]?.urns[0]?.eois[0]?.categoryMongoId).toBe("cat-b");
      expect(next[0]?.urns[0]?.eois[1]?.categoryMongoId).toBe("cat-b");
      expect(next[0]?.urns[0]?.eois[0]?.productName).toBe("Widget 2");
      expect(next[0]?.totalEois).toBe(2);
    });
  });

  describe("isAdminCategoryChangeApiErrorMessage", () => {
    it("detects category lock API errors", () => {
      expect(
        isAdminCategoryChangeApiErrorMessage(
          "Product category cannot be changed after admin final submit."
        )
      ).toBe(true);
    });
  });
});
