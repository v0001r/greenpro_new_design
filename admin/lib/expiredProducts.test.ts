import { describe, expect, it, vi, beforeEach } from "vitest";
import axios from "axios";
import {
  applyExpiredListStatusLabels,
  normalizeEoiStatusFromApi,
  normalizeUrnStatusFromApi,
  parseAdminProductsListResponse,
} from "@/lib/adminProductsList";
import {
  isExpiredReactivateConflictError,
  PRODUCT_STATUS_CERTIFIED,
  PRODUCT_STATUS_EXPIRED,
  readExpiredReactivateProductId,
  reactivateExpiredProduct,
  reactivateExpiredUrn,
} from "@/lib/products/expiredReactivate.service";
import { removeExpiredReactivatedProductsFromManufacturers } from "@/lib/expiredReactivateList";
import { shouldShowProductListActionsColumn } from "@/components/products/uncertified/UnCertifiedProductsHierarchy";

vi.mock("@/lib/api", () => ({
  api: {
    patch: vi.fn(),
  },
}));

import { api } from "@/lib/api";

describe("Expired products — list status mapping", () => {
  it("maps productStatus 4 to Expired", () => {
    expect(normalizeEoiStatusFromApi({ productStatus: 4 })).toBe("Expired");
    expect(normalizeEoiStatusFromApi({ product_status: 4 })).toBe("Expired");
  });

  it("maps expired statusLabel to Expired", () => {
    expect(normalizeEoiStatusFromApi({ statusLabel: "Expired" })).toBe("Expired");
    expect(normalizeEoiStatusFromApi({ statusLabel: "expired" })).toBe("Expired");
  });

  it("maps urn numeric status 4 to Expired", () => {
    expect(normalizeUrnStatusFromApi(4)).toBe("Expired");
  });

  it("maps urn string expired to Expired", () => {
    expect(normalizeUrnStatusFromApi("Expired")).toBe("Expired");
    expect(normalizeUrnStatusFromApi("expired")).toBe("Expired");
  });

  it("applyExpiredListStatusLabels forces Expired on URN and EOI rows", () => {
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
                  _id: "507f1f77bcf86cd799439011",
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

describe("Expired products — listing actions column", () => {
  it("hides Actions column on expired and rejected reference lists", () => {
    expect(shouldShowProductListActionsColumn({})).toBe(true);
    expect(
      shouldShowProductListActionsColumn({ expiredReactivate: { enabled: true } })
    ).toBe(false);
    expect(
      shouldShowProductListActionsColumn({ rejectedRestore: { enabled: true } })
    ).toBe(false);
  });
});

describe("Expired products — reactivate service", () => {
  beforeEach(() => {
    vi.mocked(api.patch).mockReset();
  });

  it("exports product status constants", () => {
    expect(PRODUCT_STATUS_CERTIFIED).toBe(2);
    expect(PRODUCT_STATUS_EXPIRED).toBe(4);
  });

  it("reactivateExpiredProduct PATCHes product endpoint", async () => {
    vi.mocked(api.patch).mockResolvedValueOnce({
      data: {
        success: true,
        urnNo: "URN-1",
        productId: "507f1f77bcf86cd799439011",
        fromStatus: 4,
        toStatus: 2,
      },
    });
    const result = await reactivateExpiredProduct({
      urnNo: "URN-1",
      productId: "507f1f77bcf86cd799439011",
      eoiNo: "EOI-1",
    });
    expect(api.patch).toHaveBeenCalledWith("/api/admin/products/expired-reactivate/product", {
      urnNo: "URN-1",
      productId: "507f1f77bcf86cd799439011",
      eoiNo: "EOI-1",
    });
    expect(result.toStatus).toBe(2);
  });

  it("reactivateExpiredUrn PATCHes urn endpoint", async () => {
    vi.mocked(api.patch).mockResolvedValueOnce({
      data: {
        success: true,
        urnNo: "URN-1",
        updatedCount: 2,
        updatedProductIds: ["a", "b"],
        updatedEoiNos: ["EOI-1", "EOI-2"],
      },
    });
    const result = await reactivateExpiredUrn("URN-1");
    expect(api.patch).toHaveBeenCalledWith("/api/admin/products/expired-reactivate/urn", {
      urnNo: "URN-1",
    });
    expect(result.updatedCount).toBe(2);
  });

  it("isExpiredReactivateConflictError detects 409", () => {
    expect(
      isExpiredReactivateConflictError({
        isAxiosError: true,
        response: { status: 409 },
      })
    ).toBe(true);
    expect(isExpiredReactivateConflictError(new Error("x"))).toBe(false);
  });

  it("readExpiredReactivateProductId ignores synthetic React keys", () => {
    expect(
      readExpiredReactivateProductId({
        productApiId: "507f1f77bcf86cd799439011",
        productMongoId: "",
      })
    ).toBe("507f1f77bcf86cd799439011");
    expect(
      readExpiredReactivateProductId({
        id: "eoi-EOI-1-0",
      } as { productApiId?: string; productMongoId?: string })
    ).toBe("");
  });
});

describe("Expired products — optimistic list removal", () => {
  const manufacturers = [
    {
      id: "m1",
      name: "Acme",
      totalUrns: 1,
      totalEois: 2,
      urns: [
        {
          urn: "URN-1",
          status: "Expired" as const,
          createdDate: "2026-01-01",
          createdDateIso: "2026-01-01T00:00:00.000Z",
          totalEoi: 2,
          eois: [
            {
              id: "507f1f77bcf86cd799439011",
              productMongoId: "507f1f77bcf86cd799439011",
              productApiId: "507f1f77bcf86cd799439011",
              eoiNumber: "EOI-1",
              clientName: "-",
              productName: "A",
              category: "-",
              date: "-",
              status: "Expired" as const,
              categoryMongoId: "",
              sectorId: "",
              sector: "-",
            },
            {
              id: "507f1f77bcf86cd799439012",
              productMongoId: "507f1f77bcf86cd799439012",
              productApiId: "507f1f77bcf86cd799439012",
              eoiNumber: "EOI-2",
              clientName: "-",
              productName: "B",
              category: "-",
              date: "-",
              status: "Expired" as const,
              categoryMongoId: "",
              sectorId: "",
              sector: "-",
            },
          ],
        },
      ],
    },
  ];

  it("removes a single reactivated EOI from the expired list", () => {
    const { manufacturers: next, removedEoiCount } =
      removeExpiredReactivatedProductsFromManufacturers(manufacturers, {
        type: "product",
        urnNo: "URN-1",
        productId: "507f1f77bcf86cd799439011",
      });
    expect(removedEoiCount).toBe(1);
    expect(next[0]?.urns[0]?.eois).toHaveLength(1);
    expect(next[0]?.urns[0]?.eois[0]?.eoiNumber).toBe("EOI-2");
  });

  it("removes the entire URN when all EOIs are reactivated", () => {
    const { manufacturers: next, removedEoiCount } =
      removeExpiredReactivatedProductsFromManufacturers(manufacturers, {
        type: "urn",
        urnNo: "URN-1",
      });
    expect(removedEoiCount).toBe(2);
    expect(next).toHaveLength(0);
  });
});
