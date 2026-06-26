import { describe, expect, it } from "vitest";
import { resolveRecentEoiViewPath } from "./vendorRecentEoiNavigation";

describe("resolveRecentEoiViewPath", () => {
  it("builds eoi-list route with eoiNo and urn query params", () => {
    expect(
      resolveRecentEoiViewPath({
        eoiNo: "GPPMI003041",
        productName: "Test Product 5",
        categoryName: "AAC Blocks",
        date: "2026-06-10",
        statusLabel: "Pending",
        urn: "URN-20260610013725",
      })
    ).toBe("/eoi-list?eoiNo=GPPMI003041&urn=URN-20260610013725");
  });

  it("rewrites urn-details viewHref to eoi-list", () => {
    expect(
      resolveRecentEoiViewPath({
        eoiNo: "GPPMI003041",
        productName: "Test Product 5",
        categoryName: "AAC Blocks",
        date: "2026-06-10",
        statusLabel: "Pending",
        viewHref: "/urn-details/URN-custom?eoiNo=GPPMI003041",
      })
    ).toBe("/eoi-list?eoiNo=GPPMI003041&urn=URN-custom");
  });
});
