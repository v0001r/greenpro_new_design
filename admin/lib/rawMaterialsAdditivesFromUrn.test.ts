import { describe, expect, it } from "vitest";
import {
  additivesContentPercent,
  additivesRowsFromRawMaterialsData,
  aggregateAdditivesPercentages,
  normalizeAdditivesRowsForAdmin,
  normalizeAdditivesUnitRow,
} from "./rawMaterialsAdditivesFromUrn";

describe("additivesContentPercent", () => {
  it("matches vendor max(denominator, 1) when produced is zero", () => {
    expect(additivesContentPercent(0, 0, null)).toBe(0);
    expect(additivesContentPercent(5, 0, null)).toBe(500);
  });
});

describe("additivesRowsFromRawMaterialsData", () => {
  it("flattens nested units and reads manufacturing-units key", () => {
    const rows = additivesRowsFromRawMaterialsData({
      raw_materials_additives: [{ units: [{ unitName: "Kiln", year: 2026, year1: 10, year2: 2 }] }],
      raw_materials_additives_manufacturing_units: [{ unitName: "Kiln", year: 2026, year1: 10, year2: 2 }],
    });
    expect(rows).toHaveLength(1);
    expect(rows[0].unitName).toBe("Kiln");
  });
});

describe("normalizeAdditivesRowsForAdmin", () => {
  it("returns vendor-parity placeholder when empty and ensureMinimumOne", () => {
    const rows = normalizeAdditivesRowsForAdmin([], { ensureMinimumOne: true });
    expect(rows).toHaveLength(1);
    expect(rows[0].ppcFlyAshContentPct).toBe(0);
  });
});

describe("normalizeAdditivesUnitRow (vendor layout)", () => {
  it("maps PPC/PSC/CoC fields and computes row percentages", () => {
    const row = normalizeAdditivesUnitRow({
      unitName: "Plant A",
      year: 2024,
      year1: 100,
      year2: 100,
      year3: 100,
      year1a: 10,
      year2a: 5,
      year3a: 50,
      year1b: 10,
      year2b: 5,
      year3b: 50,
    });

    expect(row.ppcProduced).toBe(100);
    expect(row.ppcFlyAshUsed).toBe(100);
    expect(row.ppcFlyAshContentPct).toBe(100);
    expect(row.pscProduced).toBe(10);
    expect(row.pscSlagUsed).toBe(5);
    expect(row.pscSlagContentPct).toBe(50);
    expect(row.cocProduced).toBe(10);
    expect(row.cocAdditivesUsed).toBe(5);
    expect(row.cocAdditivesContentPct).toBe(50);
  });
});

describe("aggregateAdditivesPercentages", () => {
  it("sums quantities then computes percent", () => {
    const agg = aggregateAdditivesPercentages([
      normalizeAdditivesUnitRow({
        year1: 100,
        year2: 100,
        year1a: 10,
        year2a: 5,
        year1b: 5,
        year2b: 10,
      }),
      normalizeAdditivesUnitRow({
        year1: 200,
        year2: 200,
        year1a: 10,
        year2a: 20,
        year1b: 0,
        year2b: 0,
      }),
    ]);

    expect(agg.ppc).toBe(100);
    expect(agg.psc).toBe(125);
    expect(agg.coc).toBe(200);
  });
});
