import { describe, expect, it } from "vitest";
import {
  ADMIN_PRODUCTS_LIST_PATH,
  PATCH_URN_STATUS_PATH,
  PRODUCT_REJECTED_STATUS,
  URN_STATUS_PROPOSAL_PENDING,
  URN_STATUS_REGISTRATION_PENDING,
  URN_UPDATE_TYPE_URN_STATUS,
  adminProductDetailsByUrnPath,
  buildAdminUpdateEoiBody,
  buildApproveUrnPatchBody,
  buildRejectUrnPatchBody,
  buildUncertifiedProductsListPayload,
  deleteProductPath,
  isApiMutationSuccess,
  nextUrnMilestoneAfter,
  resolveApproveUrnNextStatus,
  uncertifiedUrnDetailsRoute,
  updateProductRegistrationPath,
} from "@/lib/uncertifiedProductWorkflow";

describe("uncertifiedProductWorkflow", () => {
  describe("isApiMutationSuccess", () => {
    it("treats undefined body as success", () => {
      expect(isApiMutationSuccess(undefined)).toBe(true);
    });

    it("fails when success is false or status is not success", () => {
      expect(isApiMutationSuccess({ success: false })).toBe(false);
      expect(isApiMutationSuccess({ status: "error" })).toBe(false);
      expect(isApiMutationSuccess({ success: true, status: "success" })).toBe(true);
    });
  });

  describe("routes and API paths", () => {
    it("builds URN details route with encoded urn", () => {
      expect(uncertifiedUrnDetailsRoute("URN/2024/1")).toBe(
        "/dashboard/products/un-certified/urn/URN%2F2024%2F1"
      );
    });

    it("builds delete and update product paths", () => {
      expect(deleteProductPath("507f1f77bcf86cd799439011")).toBe(
        "/product/507f1f77bcf86cd799439011"
      );
      expect(updateProductRegistrationPath("507f1f77bcf86cd799439011")).toBe(
        "/product-registration/507f1f77bcf86cd799439011"
      );
    });

    it("builds admin URN details GET path from template", () => {
      expect(adminProductDetailsByUrnPath("URN-9")).toBe("/api/admin/products/details/URN-9");
    });

    it("exposes list and patch endpoints used by the page", () => {
      expect(ADMIN_PRODUCTS_LIST_PATH).toBe("/api/admin/products/list");
      expect(PATCH_URN_STATUS_PATH).toBe("/api/admin/products/urn-status");
    });
  });

  describe("buildAdminUpdateEoiBody", () => {
    it("includes urnNo and eoiNo so backend updates in place", () => {
      expect(buildAdminUpdateEoiBody("URN-1", "EOI-9", "Name", "Desc")).toEqual({
        productName: "Name",
        productDetails: "Desc",
        urnNo: "URN-1",
        eoiNo: "EOI-9",
      });
    });

    it("includes categoryId when provided", () => {
      expect(
        buildAdminUpdateEoiBody("URN-1", "EOI-9", "Name", "Desc", " 507f1f77bcf86cd799439012 ")
      ).toEqual({
        productName: "Name",
        productDetails: "Desc",
        urnNo: "URN-1",
        eoiNo: "EOI-9",
        categoryId: "507f1f77bcf86cd799439012",
      });
    });

    it("requests category assessment reset when category changed", () => {
      expect(
        buildAdminUpdateEoiBody("URN-1", "EOI-9", "Name", "Desc", {
          categoryId: "507f1f77bcf86cd799439012",
          categoryChanged: true,
          previousCategoryId: "507f1f77bcf86cd799439011",
          previousCategoryRawMaterialForms: "1,2,3",
          newCategoryRawMaterialForms: "1,2,3,4,5",
        })
      ).toEqual({
        productName: "Name",
        productDetails: "Desc",
        urnNo: "URN-1",
        eoiNo: "EOI-9",
        categoryId: "507f1f77bcf86cd799439012",
        previousCategoryId: "507f1f77bcf86cd799439011",
        resetCategoryAssessmentData: true,
      });
    });

    it("sends purged raw-material step ids when category contracts", () => {
      expect(
        buildAdminUpdateEoiBody("URN-1", "EOI-9", "Name", "Desc", {
          categoryId: "507f1f77bcf86cd799439012",
          categoryChanged: true,
          previousCategoryRawMaterialForms: "1,2,3,4,5",
          newCategoryRawMaterialForms: "1,2",
        })
      ).toEqual({
        productName: "Name",
        productDetails: "Desc",
        urnNo: "URN-1",
        eoiNo: "EOI-9",
        categoryId: "507f1f77bcf86cd799439012",
        resetCategoryAssessmentData: true,
        purgedRawMaterialStepIds: [3, 4, 5],
      });
    });
  });

  describe("buildUncertifiedProductsListPayload", () => {
    it("includes productStatus 1 and optional filters", () => {
      expect(
        buildUncertifiedProductsListPayload(2, 10, {
          search: "acme",
          status: ["Pending"],
          fromDate: "2024-01-01",
          toDate: "2024-12-31",
        })
      ).toEqual({
        page: 2,
        limit: 10,
        productStatus: 1,
        search: "acme",
        status: ["Pending"],
        fromDate: "2024-01-01",
        toDate: "2024-12-31",
      });
    });

    it("omits empty search and status arrays", () => {
      expect(buildUncertifiedProductsListPayload(1, 10, { search: "  " })).toEqual({
        page: 1,
        limit: 10,
        productStatus: 1,
      });
    });
  });

  describe("URN approve / reject payloads", () => {
    it("proposal approve moves status 0 → 1", () => {
      expect(resolveApproveUrnNextStatus(URN_STATUS_PROPOSAL_PENDING)).toBe(
        URN_STATUS_REGISTRATION_PENDING
      );
      expect(buildApproveUrnPatchBody("URN-1", URN_STATUS_PROPOSAL_PENDING)).toEqual({
        urnNo: "URN-1",
        updateStatusType: URN_UPDATE_TYPE_URN_STATUS,
        updateStatusTo: URN_STATUS_REGISTRATION_PENDING,
      });
    });

    it("follows workflow milestones after proposal stage", () => {
      expect(nextUrnMilestoneAfter(0)).toBe(3);
      expect(nextUrnMilestoneAfter(3)).toBe(4);
      expect(nextUrnMilestoneAfter(10)).toBe(11);
    });

    it("returns null approve body at final milestone", () => {
      expect(buildApproveUrnPatchBody("URN-1", 11)).toBeNull();
    });

    it("reject sets product_status to rejected (3)", () => {
      expect(buildRejectUrnPatchBody("URN-9")).toEqual({
        urnNo: "URN-9",
        updateStatusType: "product_status",
        updateStatusTo: PRODUCT_REJECTED_STATUS,
      });
    });
  });
});
