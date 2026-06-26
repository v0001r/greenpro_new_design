import { describe, expect, it } from "vitest";
import {
  buildHazardousWasteUnitMetrics,
  buildNonHazardousWasteUnitMetrics,
  buildWasteManagementFooterTotals,
} from "./wasteManagementReadMetrics";

describe("wasteManagementReadMetrics", () => {
  it("hazardous reduction uses year2 fallback when year1 is zero", () => {
    const m = buildHazardousWasteUnitMetrics({
      hazardousWasteProductionYear1: 0,
      hazardousWasteProductionYear2: 10,
      hazardousWasteProductionYear3: 10,
      hazardousWasteQuantityYear1: 0,
      hazardousWasteQuantityYear2: 50,
      hazardousWasteQuantityYear3: 40,
    });
    expect(m.reductionPercent).toBe(20);
  });

  it("non-hazardous specific waste is quantity / production", () => {
    const m = buildNonHazardousWasteUnitMetrics({
      nonHazardousWasteProductionYear3: 5,
      nonHazardousWasteWaterYear3: 10,
    });
    expect(m.specificYear3).toBe(2);
  });

  it("footer totals use weighted average reduction across multiple units", () => {
    const totals = buildWasteManagementFooterTotals([
      {
        hazardousWasteProductionYear1: 100,
        hazardousWasteProductionYear3: 100,
        hazardousWasteQuantityYear1: 20,
        hazardousWasteQuantityYear3: 10, // 50%
        nonHazardousWasteProductionYear1: 100,
        nonHazardousWasteProductionYear3: 100,
        nonHazardousWasteWaterYear1: 50,
        nonHazardousWasteWaterYear3: 40, // 20%
      },
      {
        hazardousWasteProductionYear1: 50,
        hazardousWasteProductionYear3: 50,
        hazardousWasteQuantityYear1: 5,
        hazardousWasteQuantityYear3: 5, // 0%
        nonHazardousWasteProductionYear1: 50,
        nonHazardousWasteProductionYear3: 50,
        nonHazardousWasteWaterYear1: 5,
        nonHazardousWasteWaterYear3: 10, // -100%
      },
      {
        hazardousWasteProductionYear1: 150,
        hazardousWasteProductionYear3: 150,
        hazardousWasteQuantityYear1: 30,
        hazardousWasteQuantityYear3: 15, // 50%
        nonHazardousWasteProductionYear1: 150,
        nonHazardousWasteProductionYear3: 150,
        nonHazardousWasteWaterYear1: 15,
        nonHazardousWasteWaterYear3: 15, // 0%
      },
    ]);

    expect(totals.hazardousWasteSum).toBe(300);
    expect(totals.nonHazardousWasteSum).toBe(300);
    expect(totals.hazardousFinalValue).toBeCloseTo(41.6667, 3);
    expect(totals.nonHazardousFinalValue).toBeCloseTo(-10, 3);
  });
});
