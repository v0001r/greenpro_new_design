import { describe, expect, it } from "vitest";
import { buildRenewProcessBundles } from "./renewProcessBundles";
import { PRODUCT_STATUS_CERTIFIED, PRODUCT_STATUS_REJECTED } from "./renewEligibleProducts";

describe("buildRenewProcessBundles", () => {
  const unit = {
    processMpManufacturingUnitId: 1,
    unitName: "Plant A",
    urnNo: "URN-1",
    ecdYear1: "2023",
  };

  it("does not duplicate MP units when process_mp and process_renew carry the same plant", () => {
    const bundles = buildRenewProcessBundles(
      {
        items: [
          {
            product_details: { eoiNo: "GP1", productStatus: PRODUCT_STATUS_CERTIFIED },
            process_mp_manufacturing_units: [unit],
            process_renew_mp_manufacturing_units: [{ ...unit, processMpManufacturingUnitId: 2, _id: "copy" }],
          },
        ],
        rawRoot: {},
        productDetailsList: [],
      },
      null
    );
    expect(bundles.processManufacturingUnits).toHaveLength(1);
  });

  it("uses first certified source only for MP units (matches vendor)", () => {
    const unit = { processMpManufacturingUnitId: 1, unitName: "unit1", urnNo: "URN-1" };
    const bundles = buildRenewProcessBundles(
      {
        items: [
          {
            product_details: { eoiNo: "GP1", productStatus: PRODUCT_STATUS_CERTIFIED },
            process_mp_manufacturing_units: [unit],
          },
        ],
        rawRoot: { process_mp_manufacturing_units: [{ ...unit, processMpManufacturingUnitId: 2 }] },
        productDetailsList: [],
      },
      { manufacturingUnits: [{ ...unit, processMpManufacturingUnitId: 3 }] }
    );
    expect(bundles.processManufacturingUnits).toHaveLength(1);
  });

  it("excludes manufacturing units from rejected EOIs", () => {
    const bundles = buildRenewProcessBundles(
      {
        items: [
          {
            product_details: { eoiNo: "GP1", productStatus: PRODUCT_STATUS_CERTIFIED },
            process_mp_manufacturing_units: [unit],
          },
          {
            product_details: { eoiNo: "GP2", productStatus: PRODUCT_STATUS_REJECTED },
            process_mp_manufacturing_units: [
              { processMpManufacturingUnitId: 9, unitName: "Rejected Plant", urnNo: "URN-1" },
            ],
          },
        ],
        rawRoot: {},
        productDetailsList: [],
      },
      null
    );
    expect(bundles.processManufacturingUnits).toHaveLength(1);
    expect(bundles.processManufacturingUnits[0]?.unitName).toBe("Plant A");
  });
});
