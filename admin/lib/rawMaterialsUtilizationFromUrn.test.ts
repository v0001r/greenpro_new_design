import { describe, expect, it } from "vitest";
import {
  alternativeRawMaterialQuantityMeasurementUnit,
  appendRawMaterialsPayloadValue,
  normalizeAlternativeUtilizationUnitRowsForAdmin,
  utilizationDetailRecordsFromRawMaterialsData,
  utilizationManufacturingUnitsFromRawMaterialsData,
} from "./rawMaterialsUtilizationFromUrn";

describe("utilizationManufacturingUnitsFromRawMaterialsData", () => {
  it("reads alternate manufacturing-units key", () => {
    const rows = utilizationManufacturingUnitsFromRawMaterialsData({
      raw_materials_alternative_raw_materials_manufacturing_units: [
        { unitName: "Plant A", year: 2024, yeardata1: 100, yeardata2: 5 },
      ],
    });
    expect(rows).toHaveLength(1);
    expect(rows[0].unitName).toBe("Plant A");
  });

  it("merges nested units from utilization records", () => {
    const rows = utilizationManufacturingUnitsFromRawMaterialsData({
      raw_materials_utilization: [
        {
          details: "Marble slurry",
          units: [{ unitName: "Unit 1", year: 2025, yeardata1: 50, yeardata2: 2 }],
        },
      ],
    });
    expect(rows).toHaveLength(1);
    expect(rows[0].yeardata1).toBe(50);
  });

  it("dedupes the same unit from multiple keys", () => {
    const rows = utilizationManufacturingUnitsFromRawMaterialsData({
      raw_materials_utilization_manufacturing_units: [
        { _id: "u1", unitName: "Plant A", year: 2024, yeardata1: 10 },
      ],
      raw_materials_alternative_raw_materials_manufacturing_units: [
        { _id: "u1", unitName: "Plant A", year: 2024, yeardata1: 10 },
      ],
    });
    expect(rows).toHaveLength(1);
  });
});

describe("utilizationDetailRecordsFromRawMaterialsData", () => {
  it("includes alternate utilization records", () => {
    const rows = utilizationDetailRecordsFromRawMaterialsData({
      raw_materials_alternative_raw_materials: [{ details: "Unit-wise slurry use" }],
    });
    expect(rows).toHaveLength(1);
    expect(rows[0].details).toBe("Unit-wise slurry use");
  });
});

describe("alternativeRawMaterialQuantityMeasurementUnit", () => {
  it("defaults to Tons when API stores no UOM", () => {
    expect(alternativeRawMaterialQuantityMeasurementUnit({ yeardata1: 10 })).toBe("Tons");
  });

  it("uses explicit UOM when present", () => {
    expect(alternativeRawMaterialQuantityMeasurementUnit({ unitOfMeasurement1: "MT" })).toBe("MT");
  });
});

describe("appendRawMaterialsPayloadValue", () => {
  it("maps camelCase manufacturing-units key to snake_case bucket", () => {
    const target: Record<string, Array<Record<string, unknown>>> = {};
    appendRawMaterialsPayloadValue(target, "rawMaterialsUtilizationManufacturingUnits", [
      { unitName: "Plant B", year: 2026, yeardata1: 0, yeardata2: 0 },
    ]);
    expect(target.raw_materials_utilization_manufacturing_units).toHaveLength(1);
    expect(target.raw_materials_utilization_manufacturing_units[0].unitName).toBe("Plant B");
  });
});

describe("normalizeAlternativeUtilizationUnitRowsForAdmin", () => {
  it("returns vendor-parity placeholder when no rows and ensureMinimumOne", () => {
    const rows = normalizeAlternativeUtilizationUnitRowsForAdmin([], { ensureMinimumOne: true });
    expect(rows).toHaveLength(1);
    expect(rows[0].measurementUnit1).toBe("Tons");
    expect(rows[0].row1).toBe(0);
  });

  it("maps API rows with Tons UOM and year", () => {
    const rows = normalizeAlternativeUtilizationUnitRowsForAdmin([
      { unitName: "Main Plant", year: 2026, yeardata1: 10, yeardata2: 2 },
    ]);
    expect(rows[0].year).toBe(2026);
    expect(rows[0].measurementUnit1).toBe("Tons");
    expect(rows[0].unitPercent).toBe(20);
  });
});
