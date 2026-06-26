/**
 * Read-only waste-management unit metrics — aligned with vendor wasteManagementProcessUnitModel.
 */

import { formatEcd2, reductionWithFallback } from "@/lib/manufacturingEcdMetrics";

export type WasteManagementApiUnit = Record<string, unknown>;

function num(unit: WasteManagementApiUnit, key: string): number {
  const n = Number(unit[key]);
  return Number.isFinite(n) ? n : 0;
}

function yearVal(unit: WasteManagementApiUnit, base: string, year: 1 | 2 | 3): number {
  return num(unit, `${base}Year${year}`);
}

function safeDiv(a: number, b: number): number {
  if (!b || !Number.isFinite(a) || !Number.isFinite(b)) return 0;
  return a / b;
}

export function calcSpecificHazardousWasteFromRecord(
  unit: WasteManagementApiUnit,
  year: 1 | 2 | 3
): number {
  return safeDiv(yearVal(unit, "hazardousWasteQuantity", year), yearVal(unit, "hazardousWasteProduction", year));
}

export function calcSpecificNonHazardousWasteFromRecord(
  unit: WasteManagementApiUnit,
  year: 1 | 2 | 3
): number {
  return safeDiv(yearVal(unit, "nonHazardousWasteWater", year), yearVal(unit, "nonHazardousWasteProduction", year));
}

export type HazardousWasteUnitMetrics = {
  productionYear1: number;
  productionYear2: number;
  productionYear3: number;
  quantityYear1: number;
  quantityYear2: number;
  quantityYear3: number;
  specificYear1: number;
  specificYear2: number;
  specificYear3: number;
  reductionPercent: number;
};

export function buildHazardousWasteUnitMetrics(unit: WasteManagementApiUnit): HazardousWasteUnitMetrics {
  const s1 = calcSpecificHazardousWasteFromRecord(unit, 1);
  const s2 = calcSpecificHazardousWasteFromRecord(unit, 2);
  const s3 = calcSpecificHazardousWasteFromRecord(unit, 3);
  return {
    productionYear1: yearVal(unit, "hazardousWasteProduction", 1),
    productionYear2: yearVal(unit, "hazardousWasteProduction", 2),
    productionYear3: yearVal(unit, "hazardousWasteProduction", 3),
    quantityYear1: yearVal(unit, "hazardousWasteQuantity", 1),
    quantityYear2: yearVal(unit, "hazardousWasteQuantity", 2),
    quantityYear3: yearVal(unit, "hazardousWasteQuantity", 3),
    specificYear1: s1,
    specificYear2: s2,
    specificYear3: s3,
    reductionPercent: reductionWithFallback(s1, s2, s3),
  };
}

export type NonHazardousWasteUnitMetrics = {
  productionYear1: number;
  productionYear2: number;
  productionYear3: number;
  quantityYear1: number;
  quantityYear2: number;
  quantityYear3: number;
  specificYear1: number;
  specificYear2: number;
  specificYear3: number;
  reductionPercent: number;
};

export function buildNonHazardousWasteUnitMetrics(unit: WasteManagementApiUnit): NonHazardousWasteUnitMetrics {
  const s1 = calcSpecificNonHazardousWasteFromRecord(unit, 1);
  const s2 = calcSpecificNonHazardousWasteFromRecord(unit, 2);
  const s3 = calcSpecificNonHazardousWasteFromRecord(unit, 3);
  return {
    productionYear1: yearVal(unit, "nonHazardousWasteProduction", 1),
    productionYear2: yearVal(unit, "nonHazardousWasteProduction", 2),
    productionYear3: yearVal(unit, "nonHazardousWasteProduction", 3),
    quantityYear1: yearVal(unit, "nonHazardousWasteWater", 1),
    quantityYear2: yearVal(unit, "nonHazardousWasteWater", 2),
    quantityYear3: yearVal(unit, "nonHazardousWasteWater", 3),
    specificYear1: s1,
    specificYear2: s2,
    specificYear3: s3,
    reductionPercent: reductionWithFallback(s1, s2, s3),
  };
}

export type WasteManagementFooterTotals = {
  hazardousWasteSum: number;
  nonHazardousWasteSum: number;
  hazardousFinalValue: number;
  nonHazardousFinalValue: number;
};

/** Footer cards on admin WM tab — same fields as uncertified UrnProcessDetail. */
export function buildWasteManagementFooterTotals(units: WasteManagementApiUnit[]): WasteManagementFooterTotals {
  type Acc = {
    hazardousWasteSum: number;
    nonHazardousWasteSum: number;
    hazardousWeightedNumerator: number;
    nonHazardousWeightedNumerator: number;
  };

  const acc = units.reduce<Acc>(
    (state, unit) => {
      const hazardousProdLatest = yearVal(unit, "hazardousWasteProduction", 3);
      const nonHazProdLatest = yearVal(unit, "nonHazardousWasteProduction", 3);
      const hazardousMetrics = buildHazardousWasteUnitMetrics(unit);
      const nonHazardousMetrics = buildNonHazardousWasteUnitMetrics(unit);
      return {
        hazardousWasteSum: state.hazardousWasteSum + hazardousProdLatest,
        nonHazardousWasteSum: state.nonHazardousWasteSum + nonHazProdLatest,
        hazardousWeightedNumerator:
          state.hazardousWeightedNumerator + hazardousMetrics.reductionPercent * hazardousProdLatest,
        nonHazardousWeightedNumerator:
          state.nonHazardousWeightedNumerator + nonHazardousMetrics.reductionPercent * nonHazProdLatest,
      };
    },
    {
      hazardousWasteSum: 0,
      nonHazardousWasteSum: 0,
      hazardousWeightedNumerator: 0,
      nonHazardousWeightedNumerator: 0,
    }
  );

  const hazardousFinalValue =
    acc.hazardousWasteSum > 0 ? acc.hazardousWeightedNumerator / acc.hazardousWasteSum : 0;
  const nonHazardousFinalValue =
    acc.nonHazardousWasteSum > 0
      ? acc.nonHazardousWeightedNumerator / acc.nonHazardousWasteSum
      : 0;

  return {
    hazardousWasteSum: acc.hazardousWasteSum,
    nonHazardousWasteSum: acc.nonHazardousWasteSum,
    hazardousFinalValue,
    nonHazardousFinalValue,
  };
}

export function formatWmMetric(value: number): string {
  return formatEcd2(value);
}
