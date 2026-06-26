import { describe, expect, it } from "vitest";
import { dedupeManufacturingUnits, sortWasteManagementUnitsStableOrder } from "./processManufacturingAggregate";

describe("dedupeManufacturingUnits (vendor)", () => {
  it("keeps persisted rows with distinct DB ids even when some are still empty shells", () => {
    const deduped = dedupeManufacturingUnits([
      { processMpManufacturingUnitId: 1, unitName: "", ecdProductionYear3: 0 },
      { processMpManufacturingUnitId: 2, unitName: "", ecdProductionYear3: 0 },
      {
        processMpManufacturingUnitId: 3,
        unitName: "Plant A",
        ecdProductionYear3: 100,
        updatedDate: "2025-06-01",
      },
    ]);
    expect(deduped).toHaveLength(3);
    const plantA = deduped.find((u) => u.unitName === "Plant A");
    expect(plantA?.ecdProductionYear3).toBe(100);
  });

  it("keeps latest row per plant name after resubmit", () => {
    const deduped = dedupeManufacturingUnits([
      { processMpManufacturingUnitId: 1, unitName: "Plant A", ecdProductionYear3: 10 },
      { processMpManufacturingUnitId: 2, unitName: "Plant A", ecdProductionYear3: 99 },
    ]);
    expect(deduped).toHaveLength(1);
    expect(deduped[0]?.ecdProductionYear3).toBe(99);
  });

  it("keeps multiple saved units when unitName is blank but DB ids differ", () => {
    const deduped = dedupeManufacturingUnits([
      { processMpManufacturingUnitId: 10, unitName: "", ecdProductionYear3: 1 },
      { processMpManufacturingUnitId: 11, unitName: "", ecdProductionYear3: 2 },
      { processMpManufacturingUnitId: 12, unitName: "", ecdProductionYear3: 3 },
    ]);
    expect(deduped).toHaveLength(3);
  });

  it("drops only unsaved empty shells when substantive rows exist", () => {
    const deduped = dedupeManufacturingUnits([
      { processMpManufacturingUnitId: 0, unitName: "", ecdProductionYear3: 0 },
      { processMpManufacturingUnitId: 9, unitName: "Plant A", ecdProductionYear3: 50 },
    ]);
    expect(deduped).toHaveLength(1);
    expect(deduped[0]?.processMpManufacturingUnitId).toBe(9);
  });

  it("wm: keeps two server rows when unit name and hazardous years match but WM DB ids differ", () => {
    const deduped = dedupeManufacturingUnits([
      {
        processWmManufacturingUnitId: 1,
        unitName: "Plant A",
        hazardousWasteYear1: "2020",
        hazardousWasteYear2: "2021",
        hazardousWasteYear3: "2022",
        hazardousWasteProductionYear3: 10,
      },
      {
        processWmManufacturingUnitId: 2,
        unitName: "Plant A",
        hazardousWasteYear1: "2020",
        hazardousWasteYear2: "2021",
        hazardousWasteYear3: "2022",
        hazardousWasteProductionYear3: 99,
      },
    ]);
    expect(deduped).toHaveLength(2);
    const ids = deduped.map((u) => (u as { processWmManufacturingUnitId?: number }).processWmManufacturingUnitId).sort();
    expect(ids).toEqual([1, 2]);
  });

  it("wm: merges duplicate WM DB id copies and keeps the row with higher WM completeness / score", () => {
    const deduped = dedupeManufacturingUnits([
      {
        processWmManufacturingUnitId: 1,
        unitName: "A",
        hazardousWasteYear3: "2022",
        hazardousWasteProductionYear3: 10,
        updatedDate: "2025-01-01",
      },
      {
        processWmManufacturingUnitId: 1,
        unitName: "A",
        hazardousWasteYear3: "2022",
        hazardousWasteProductionYear3: 50,
        updatedDate: "2025-06-01",
      },
    ]);
    expect(deduped).toHaveLength(1);
    expect((deduped[0] as { hazardousWasteProductionYear3?: number }).hazardousWasteProductionYear3).toBe(50);
  });
});

describe("sortWasteManagementUnitsStableOrder", () => {
  it("orders by processWmManufacturingUnitId ascending regardless of input array order", () => {
    const sorted = sortWasteManagementUnitsStableOrder([
      { processWmManufacturingUnitId: 30, unitName: "C" },
      { processWmManufacturingUnitId: 10, unitName: "A" },
      { processWmManufacturingUnitId: 20, unitName: "B" },
    ]);
    expect(sorted.map((u) => u.processWmManufacturingUnitId)).toEqual([10, 20, 30]);
  });
});
