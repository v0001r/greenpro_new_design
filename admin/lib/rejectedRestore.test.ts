import { describe, expect, it, vi, beforeEach } from "vitest";
import type { UncertifiedUrn } from "@/lib/adminProductsList";
import {
  allowedTargetsFromUrnRow,
  isRejectedRestoreConflictError,
  rejectedRestoreProductSuccessMessage,
  rejectedRestoreUrnSuccessMessage,
  restoreRejectedProduct,
  restoreRejectedUrn,
  targetStatusForRestore,
} from "@/lib/products/rejectedRestore.service";

vi.mock("@/lib/api", () => ({
  api: {
    get: vi.fn(),
    patch: vi.fn(),
  },
}));

import { api } from "@/lib/api";

function baseUrn(overrides: Partial<UncertifiedUrn> = {}): UncertifiedUrn {
  return {
    urn: "URN-1",
    createdDate: "-",
    createdDateIso: "",
    status: "Rejected",
    totalEoi: 1,
    eois: [],
    ...overrides,
  };
}

describe("rejectedRestore.service", () => {
  beforeEach(() => {
    vi.mocked(api.patch).mockReset();
    vi.mocked(api.get).mockReset();
  });

  it("targetStatusForRestore maps uncertified and certified", () => {
    expect(targetStatusForRestore("uncertified")).toBe(0);
    expect(targetStatusForRestore("certified")).toBe(2);
  });

  it("allowedTargetsFromUrnRow uses list allowedTargets when present", () => {
    expect(
      allowedTargetsFromUrnRow(baseUrn({ allowedTargets: ["certified"] }))
    ).toEqual(["certified"]);
    expect(
      allowedTargetsFromUrnRow(baseUrn({ allowedTargets: ["uncertified", "certified"] }))
    ).toEqual(["uncertified", "certified"]);
  });

  it("allowedTargetsFromUrnRow infers from hasCertifiedProducts", () => {
    expect(allowedTargetsFromUrnRow(baseUrn({ hasCertifiedProducts: true }))).toEqual([
      "certified",
    ]);
    expect(allowedTargetsFromUrnRow(baseUrn({ hasCertifiedProducts: false }))).toEqual([
      "uncertified",
    ]);
    expect(allowedTargetsFromUrnRow(baseUrn())).toBeNull();
  });

  it("rejectedRestore success message helpers", () => {
    expect(rejectedRestoreProductSuccessMessage("GPPMI001")).toBe(
      "Product GPPMI001 restored successfully."
    );
    expect(rejectedRestoreUrnSuccessMessage(2)).toBe(
      "URN restored successfully. 2 products updated."
    );
  });

  it("restoreRejectedProduct PATCHes product endpoint", async () => {
    vi.mocked(api.patch).mockResolvedValue({
      data: {
        success: true,
        urnNo: "URN-1",
        productId: "abc",
        fromStatus: 3,
        toStatus: 0,
      },
    });
    const result = await restoreRejectedProduct({
      urnNo: "URN-1",
      productId: "abc",
      eoiNo: "GPPMI001",
      targetStatus: 0,
    });
    expect(api.patch).toHaveBeenCalledWith(
      "/api/admin/products/rejected-restore/product",
      {
        urnNo: "URN-1",
        productId: "abc",
        eoiNo: "GPPMI001",
        targetStatus: 0,
      },
      { timeout: 120_000 }
    );
    expect(result.toStatus).toBe(0);
  });

  it("restoreRejectedUrn PATCHes urn endpoint", async () => {
    vi.mocked(api.patch).mockResolvedValue({
      data: {
        success: true,
        urnNo: "URN-1",
        targetStatus: 2,
        updatedCount: 2,
        updatedProductIds: ["a", "b"],
        updatedEoiNos: ["E1", "E2"],
      },
    });
    const result = await restoreRejectedUrn({ urnNo: "URN-1", targetStatus: 2 });
    expect(api.patch).toHaveBeenCalledWith(
      "/api/admin/products/rejected-restore/urn",
      {
        urnNo: "URN-1",
        targetStatus: 2,
      },
      { timeout: 120_000 }
    );
    expect(result.updatedCount).toBe(2);
  });

  it("isRejectedRestoreConflictError detects 409", () => {
    expect(
      isRejectedRestoreConflictError({
        isAxiosError: true,
        response: { status: 409 },
      })
    ).toBe(true);
    expect(isRejectedRestoreConflictError(new Error("x"))).toBe(false);
  });
});
