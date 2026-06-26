/** Read-only Energy Consumption Details metrics — aligned with vendor manufacturing ECD table. */

import {
  computeReductionInSpecificElectricalSecYear1FromInputs,
  computeReductionInSpecificThermalSecYear1FromInputs,
  computeSpecificElectricalSecDisplayFromInputs,
  type MpUnitEcdLiveInputs,
  type MpUnitThermalLiveInputs,
} from './manufacturingEcdApiDisplay';

export type ManufacturingEcdUnit = Record<string, unknown>;

export type EcdDisplayRow = {
  sno: number;
  parameter: string;
  unit: string;
  y1: string;
  y2: string;
  y3: string;
};

function num(unit: ManufacturingEcdUnit, key: string): number {
  const n = Number(unit[key]);
  return Number.isFinite(n) ? n : 0;
}

function str(unit: ManufacturingEcdUnit, key: string, fallback = ''): string {
  const v = unit[key];
  if (v == null || v === '') return fallback;
  return String(v);
}

function safeDiv(a: number, b: number): number {
  if (!b || !Number.isFinite(a) || !Number.isFinite(b)) return 0;
  return a / b;
}

function pctReduction(base: number, now: number): number {
  if (!base) return 0;
  return ((base - now) / base) * 100;
}

export function reductionWithFallback(base1: number, base2: number, current: number): number {
  if (base1 > 0) return pctReduction(base1, current);
  if (base2 > 0) return pctReduction(base2, current);
  return 0;
}

function toKwh(value: number, unit: string): number {
  const u = (unit || '').toLowerCase();
  if (u === 'mwh') return value * 1000;
  return value;
}

export function formatEcd2(value: number): string {
  if (!Number.isFinite(value)) return '0.00';
  return value.toFixed(2);
}

function yearVal(unit: ManufacturingEcdUnit, base: string, year: 1 | 2 | 3): number {
  return num(unit, `${base}Year${year}`);
}

export function calcTotalThermal(unit: ManufacturingEcdUnit, year: 1 | 2 | 3): number {
  const f1 = yearVal(unit, 'ecdThermalFuel1', year);
  const f2 = yearVal(unit, 'ecdThermalFuel2', year);
  const f3 = yearVal(unit, 'ecdThermalFuel3', year);
  const cv1 = yearVal(unit, 'ecdCalorificFuel1', year);
  const cv2 = yearVal(unit, 'ecdCalorificFuel2', year);
  const cv3 = yearVal(unit, 'ecdCalorificFuel3', year);
  return f1 * cv1 + f2 * cv2 + f3 * cv3;
}


function calcSpecificThermal(unit: ManufacturingEcdUnit, year: 1 | 2 | 3): number {
  const prod = yearVal(unit, 'ecdProduction', year);
  return safeDiv(calcTotalThermal(unit, year), prod);
}

export function calcTotalEnergy(unit: ManufacturingEcdUnit, year: 1 | 2 | 3): number {
  const elec = yearVal(unit, 'ecdElectric', year);
  const elecKwh = toKwh(elec, str(unit, 'ecdElectricUnit', 'kWh'));
  return elecKwh * 2750 + calcTotalThermal(unit, year);
}

export function calcSpecificWater(unit: ManufacturingEcdUnit, year: 1 | 2 | 3): number {
  return safeDiv(yearVal(unit, 'wcdWater', year), yearVal(unit, 'wcdProduction', year));
}

/** Onsite renewable total (kCal) — vendor: kWh sources × 2750 + biomass + solar thermal. */
export function calcOnsiteRenewableKcal(unit: ManufacturingEcdUnit): number {
  const baseKwh = num(unit, 'reSolarPhotovoltaic') + num(unit, 'reWind');
  const others = num(unit, 'reOthers');
  const othersUnit = str(unit, 'reOthersUnit', 'kWh');
  const othersKwh = othersUnit.toLowerCase() === 'kcal' ? 0 : others;
  const othersKcal = othersUnit.toLowerCase() === 'kcal' ? others : 0;
  const onsiteKwh = baseKwh + othersKwh;
  return onsiteKwh * 2750 + num(unit, 'reBiomass') + num(unit, 'reSolarThermal') + othersKcal;
}

/** Offsite renewable (kCal) — vendor: offsiteRenewablePower kWh × 2750. */
export function calcOffsiteRenewableKcal(unit: ManufacturingEcdUnit): number {
  return num(unit, 'offsiteRenewablePower') * 2750;
}

export type WaterConsumptionUnitMetrics = {
  productionYear1: number;
  productionYear2: number;
  productionYear3: number;
  waterYear1: number;
  waterYear2: number;
  waterYear3: number;
  specificWaterYear1: number;
  specificWaterYear2: number;
  specificWaterYear3: number;
  reductionPercent: number;
};

export function buildWaterConsumptionUnitMetrics(unit: ManufacturingEcdUnit): WaterConsumptionUnitMetrics {
  const sw1 = calcSpecificWater(unit, 1);
  const sw2 = calcSpecificWater(unit, 2);
  const sw3 = calcSpecificWater(unit, 3);
  return {
    productionYear1: yearVal(unit, 'wcdProduction', 1),
    productionYear2: yearVal(unit, 'wcdProduction', 2),
    productionYear3: yearVal(unit, 'wcdProduction', 3),
    waterYear1: yearVal(unit, 'wcdWater', 1),
    waterYear2: yearVal(unit, 'wcdWater', 2),
    waterYear3: yearVal(unit, 'wcdWater', 3),
    specificWaterYear1: sw1,
    specificWaterYear2: sw2,
    specificWaterYear3: sw3,
    reductionPercent: reductionWithFallback(sw1, sw2, sw3),
  };
}

export type ManufacturingWeightedTotals = {
  overallEnergyReductionPercent: number;
  overallWaterReductionPercent: number;
  overallRenewablePercent: number;
};

/**
 * URN-level weighted averages across manufacturing units (initial uncertified admin flow).
 * SEC reduction: (Σ energy Y1 / Σ prod Y1) vs (Σ energy Y3 / Σ prod Y3).
 */
type ManufacturingAggregateAcc = {
  production1: number;
  production3: number;
  totalEnergy1: number;
  totalEnergy3: number;
  water1: number;
  water3: number;
  renewableKcal: number;
};

export function buildManufacturingWeightedTotals(
  units: ManufacturingEcdUnit[]
): ManufacturingWeightedTotals {
  const aggregate = units.reduce<ManufacturingAggregateAcc>(
    (acc, unit) => ({
      production1: acc.production1 + yearVal(unit, 'ecdProduction', 1),
      production3: acc.production3 + yearVal(unit, 'ecdProduction', 3),
      totalEnergy1: acc.totalEnergy1 + calcTotalEnergy(unit, 1),
      totalEnergy3: acc.totalEnergy3 + calcTotalEnergy(unit, 3),
      water1: acc.water1 + yearVal(unit, 'wcdWater', 1),
      water3: acc.water3 + yearVal(unit, 'wcdWater', 3),
      renewableKcal:
        acc.renewableKcal + calcOnsiteRenewableKcal(unit) + calcOffsiteRenewableKcal(unit),
    }),
    {
      production1: 0,
      production3: 0,
      totalEnergy1: 0,
      totalEnergy3: 0,
      water1: 0,
      water3: 0,
      renewableKcal: 0,
    }
  );

  const overallSecYear1 =
    aggregate.production1 > 0 ? aggregate.totalEnergy1 / aggregate.production1 : 0;
  const overallSecYear3 =
    aggregate.production3 > 0 ? aggregate.totalEnergy3 / aggregate.production3 : 0;
  const overallEnergyReduction = reductionWithFallback(overallSecYear1, 0, overallSecYear3);

  /** Matches uncertified admin: Σ water / Σ ecd production (not wcd production). */
  const overallSwcYear1 =
    aggregate.production1 > 0 ? aggregate.water1 / aggregate.production1 : 0;
  const overallSwcYear3 =
    aggregate.production3 > 0 ? aggregate.water3 / aggregate.production3 : 0;
  const overallWaterReduction = reductionWithFallback(overallSwcYear1, 0, overallSwcYear3);

  const overallRenewablePercent =
    aggregate.totalEnergy3 > 0 ? (aggregate.renewableKcal / aggregate.totalEnergy3) * 100 : 0;

  return {
    overallEnergyReductionPercent: overallEnergyReduction,
    overallWaterReductionPercent: overallWaterReduction,
    overallRenewablePercent,
  };
}

function calcOverallSec(unit: ManufacturingEcdUnit, year: 1 | 2 | 3): number {
  const prod = yearVal(unit, 'ecdProduction', year);
  return safeDiv(calcTotalEnergy(unit, year), prod);
}

function optionalYearNum(unit: ManufacturingEcdUnit, key: string): number | null {
  const v = unit[key];
  if (v == null || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function liveEcdInputs(unit: ManufacturingEcdUnit): MpUnitEcdLiveInputs {
  return {
    ecdProductionYear1: optionalYearNum(unit, 'ecdProductionYear1'),
    ecdProductionYear2: optionalYearNum(unit, 'ecdProductionYear2'),
    ecdProductionYear3: optionalYearNum(unit, 'ecdProductionYear3'),
    ecdElectricYear1: optionalYearNum(unit, 'ecdElectricYear1'),
    ecdElectricYear2: optionalYearNum(unit, 'ecdElectricYear2'),
    ecdElectricYear3: optionalYearNum(unit, 'ecdElectricYear3'),
    ecdElectricUnit: str(unit, 'ecdElectricUnit', 'kWh'),
  };
}

function liveThermalInputs(unit: ManufacturingEcdUnit): MpUnitThermalLiveInputs {
  const thermalKeys = [
    'ecdThermalFuel1Year1',
    'ecdThermalFuel1Year2',
    'ecdThermalFuel1Year3',
    'ecdThermalFuel2Year1',
    'ecdThermalFuel2Year2',
    'ecdThermalFuel2Year3',
    'ecdThermalFuel3Year1',
    'ecdThermalFuel3Year2',
    'ecdThermalFuel3Year3',
    'ecdCalorificFuel1Year1',
    'ecdCalorificFuel1Year2',
    'ecdCalorificFuel1Year3',
    'ecdCalorificFuel2Year1',
    'ecdCalorificFuel2Year2',
    'ecdCalorificFuel2Year3',
    'ecdCalorificFuel3Year1',
    'ecdCalorificFuel3Year2',
    'ecdCalorificFuel3Year3',
  ] as const;
  const thermal: MpUnitThermalLiveInputs = { ...liveEcdInputs(unit) };
  for (const key of thermalKeys) {
    thermal[key] = optionalYearNum(unit, key);
  }
  return thermal;
}

/** All 16 Energy Consumption Details rows for admin read-only display. */
export function buildEnergyConsumptionDisplayRows(unit: ManufacturingEcdUnit): EcdDisplayRow[] {
  const f2 = formatEcd2;
  const dash = '—';
  const prodUnit = str(unit, 'ecdProductionUnit', 'Units');
  const elecUnit = str(unit, 'ecdElectricUnit', 'kWh');
  const elecUnitLabel = `${elecUnit} / ${prodUnit}`;
  const thermalUnitLabel = `kCal / ${prodUnit}`;

  const liveInputs = liveEcdInputs(unit);
  const thermalInputs = liveThermalInputs(unit);
  const [secY1, secY2, secY3] = computeSpecificElectricalSecDisplayFromInputs(liveInputs);
  const secRedDisplay = computeReductionInSpecificElectricalSecYear1FromInputs(liveInputs);
  const stcRedDisplay = computeReductionInSpecificThermalSecYear1FromInputs(thermalInputs);

  const stc1 = calcSpecificThermal(unit, 1);
  const stc2 = calcSpecificThermal(unit, 2);
  const stc3 = calcSpecificThermal(unit, 3);

  const totalTherm1 = calcTotalThermal(unit, 1);
  const totalTherm2 = calcTotalThermal(unit, 2);
  const totalTherm3 = calcTotalThermal(unit, 3);

  const totalEnergy1 = calcTotalEnergy(unit, 1);
  const totalEnergy2 = calcTotalEnergy(unit, 2);
  const totalEnergy3 = calcTotalEnergy(unit, 3);

  const overallSec1 = calcOverallSec(unit, 1);
  const overallSec2 = calcOverallSec(unit, 2);
  const overallSec3 = calcOverallSec(unit, 3);
  const overallSecRed = reductionWithFallback(overallSec1, overallSec2, overallSec3);

  const fuelUnit = (n: 1 | 2 | 3) => str(unit, `ecdThermalUnitFuel${n}`, 'Units');

  return [
    {
      sno: 1,
      parameter: 'Production',
      unit: prodUnit,
      y1: f2(yearVal(unit, 'ecdProduction', 1)),
      y2: f2(yearVal(unit, 'ecdProduction', 2)),
      y3: f2(yearVal(unit, 'ecdProduction', 3)),
    },
    {
      sno: 2,
      parameter: 'Electricity Consumption',
      unit: elecUnit,
      y1: f2(yearVal(unit, 'ecdElectric', 1)),
      y2: f2(yearVal(unit, 'ecdElectric', 2)),
      y3: f2(yearVal(unit, 'ecdElectric', 3)),
    },
    {
      sno: 3,
      parameter: 'Specific Electrical Energy Consumption',
      unit: elecUnitLabel,
      y1: secY1,
      y2: secY2,
      y3: secY3,
    },
    {
      sno: 4,
      parameter: 'Reduction in Specific Electrical Energy Consumption',
      unit: '%',
      y1: secRedDisplay,
      y2: dash,
      y3: dash,
    },
    {
      sno: 5,
      parameter: 'Thermal Energy (Fuel 1)',
      unit: fuelUnit(1),
      y1: f2(yearVal(unit, 'ecdThermalFuel1', 1)),
      y2: f2(yearVal(unit, 'ecdThermalFuel1', 2)),
      y3: f2(yearVal(unit, 'ecdThermalFuel1', 3)),
    },
    {
      sno: 6,
      parameter: 'Calorific Value (Fuel 1)',
      unit: `kCal / ${fuelUnit(1)}`,
      y1: f2(yearVal(unit, 'ecdCalorificFuel1', 1)),
      y2: f2(yearVal(unit, 'ecdCalorificFuel1', 2)),
      y3: f2(yearVal(unit, 'ecdCalorificFuel1', 3)),
    },
    {
      sno: 7,
      parameter: 'Thermal Energy (Fuel 2)',
      unit: fuelUnit(2),
      y1: f2(yearVal(unit, 'ecdThermalFuel2', 1)),
      y2: f2(yearVal(unit, 'ecdThermalFuel2', 2)),
      y3: f2(yearVal(unit, 'ecdThermalFuel2', 3)),
    },
    {
      sno: 8,
      parameter: 'Calorific Value (Fuel 2)',
      unit: `kCal / ${fuelUnit(2)}`,
      y1: f2(yearVal(unit, 'ecdCalorificFuel2', 1)),
      y2: f2(yearVal(unit, 'ecdCalorificFuel2', 2)),
      y3: f2(yearVal(unit, 'ecdCalorificFuel2', 3)),
    },
    {
      sno: 9,
      parameter: 'Thermal Energy (Fuel 3)',
      unit: fuelUnit(3),
      y1: f2(yearVal(unit, 'ecdThermalFuel3', 1)),
      y2: f2(yearVal(unit, 'ecdThermalFuel3', 2)),
      y3: f2(yearVal(unit, 'ecdThermalFuel3', 3)),
    },
    {
      sno: 10,
      parameter: 'Calorific Value (Fuel 3)',
      unit: `kCal / ${fuelUnit(3)}`,
      y1: f2(yearVal(unit, 'ecdCalorificFuel3', 1)),
      y2: f2(yearVal(unit, 'ecdCalorificFuel3', 2)),
      y3: f2(yearVal(unit, 'ecdCalorificFuel3', 3)),
    },
    {
      sno: 11,
      parameter: 'Total Thermal Energy Consumption',
      unit: 'kCal',
      y1: f2(totalTherm1),
      y2: f2(totalTherm2),
      y3: f2(totalTherm3),
    },
    {
      sno: 12,
      parameter: 'Specific Thermal Energy Consumption',
      unit: thermalUnitLabel,
      y1: f2(stc1),
      y2: f2(stc2),
      y3: f2(stc3),
    },
    {
      sno: 13,
      parameter: 'Reduction in Specific Thermal Energy Consumption',
      unit: '%',
      y1: stcRedDisplay,
      y2: dash,
      y3: dash,
    },
    {
      sno: 14,
      parameter: 'Total Energy Consumption',
      unit: 'kCal',
      y1: f2(totalEnergy1),
      y2: f2(totalEnergy2),
      y3: f2(totalEnergy3),
    },
    {
      sno: 15,
      parameter: 'Overall Specific Energy Consumption',
      unit: `kCal / ${prodUnit}`,
      y1: f2(overallSec1),
      y2: f2(overallSec2),
      y3: f2(overallSec3),
    },
    {
      sno: 16,
      parameter: 'Reduction in Overall SEC',
      unit: '%',
      y1: f2(overallSecRed),
      y2: dash,
      y3: dash,
    },
  ];
}
