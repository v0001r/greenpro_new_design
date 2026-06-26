import { parseOptionalEcdNumericInput } from '@/lib/ecdNumericInput';
import {
  applyEcdYear2Cascade,
  applyEcdYear3Cascade,
  getEcdYear1OptionsForYear2,
  hydrateEcdYearFieldsFromSaved,
} from '@/lib/manufacturingEnergyYears';
import {
  isRenewableEnergyUtilizationYes,
  renewableEnergyUtilizationFromApi,
  renewableEnergyUtilizationToApi,
} from '@/lib/renewableEnergyUtilization';
import type { ProcessMpManufacturingUnitDto } from '@/services/processMpManufacturingUnits.service';

export type RenewableEnergyUtilization = 'yes' | 'no' | '1' | '2';

/** `undefined` = blank cell; `0` = user-entered zero (shown and saved). */
export type MpOptionalNumber = number | undefined;

export type ManufacturingUnitRow = {
  id: string;
  isOpen: boolean;
  unitName: string;
  renewableEnergyUtilization: RenewableEnergyUtilization;

  ecdYear1: string;
  ecdYear2: string;
  ecdYear3: string;
  ecdProductionUnit: string;
  ecdProductionYear1: MpOptionalNumber;
  ecdProductionYear2: MpOptionalNumber;
  ecdProductionYear3: MpOptionalNumber;
  ecdElectricUnit: string;
  ecdElectricYear1: MpOptionalNumber;
  ecdElectricYear2: MpOptionalNumber;
  ecdElectricYear3: MpOptionalNumber;

  ecdThermalUnitFuel1: string;
  ecdThermalUnitFuel2: string;
  ecdThermalUnitFuel3: string;
  ecdThermalFuel1Year1: MpOptionalNumber;
  ecdThermalFuel1Year2: MpOptionalNumber;
  ecdThermalFuel1Year3: MpOptionalNumber;
  ecdThermalFuel2Year1: MpOptionalNumber;
  ecdThermalFuel2Year2: MpOptionalNumber;
  ecdThermalFuel2Year3: MpOptionalNumber;
  ecdThermalFuel3Year1: MpOptionalNumber;
  ecdThermalFuel3Year2: MpOptionalNumber;
  ecdThermalFuel3Year3: MpOptionalNumber;
  ecdCalorificFuel1Year1: MpOptionalNumber;
  ecdCalorificFuel1Year2: MpOptionalNumber;
  ecdCalorificFuel1Year3: MpOptionalNumber;
  ecdCalorificFuel2Year1: MpOptionalNumber;
  ecdCalorificFuel2Year2: MpOptionalNumber;
  ecdCalorificFuel2Year3: MpOptionalNumber;
  ecdCalorificFuel3Year1: MpOptionalNumber;
  ecdCalorificFuel3Year2: MpOptionalNumber;
  ecdCalorificFuel3Year3: MpOptionalNumber;

  ecdTextareaNewUnits: string;

  wcdYear1: string;
  wcdYear2: string;
  wcdYear3: string;
  wcdProductionUnit: string;
  wcdWaterUnit: string;
  wcdProductionYear1: MpOptionalNumber;
  wcdProductionYear2: MpOptionalNumber;
  wcdProductionYear3: MpOptionalNumber;
  wcdWaterYear1: MpOptionalNumber;
  wcdWaterYear2: MpOptionalNumber;
  wcdWaterYear3: MpOptionalNumber;

  reYear: string;
  reSolarPhotovoltaic: MpOptionalNumber;
  reWind: MpOptionalNumber;
  reBiomass: MpOptionalNumber;
  reSolarThermal: MpOptionalNumber;
  reOthersUnit: string;
  reOthers: MpOptionalNumber;
  offsiteRenewablePower: MpOptionalNumber;

  measuresImplementedMpUnits: string;
  detailsOfRainWaterHarvestingMpUnits: string;

  ecdYearCascadeActive: boolean;
  isPersistedUnit: boolean;
  processMpManufacturingUnitId?: number;
  ecdYear1Options: string[];
  ecdYear2Options: string[];
};

export const MP_DEFAULT_PRODUCTION_MEASURE_UNIT = 'M³';

export function makeManufacturingUnit(): ManufacturingUnitRow {
  return {
    id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    isOpen: false,
    unitName: '',
    renewableEnergyUtilization: 'yes',
    ecdYear1: '',
    ecdYear2: '',
    ecdYear3: '',
    ecdProductionUnit: MP_DEFAULT_PRODUCTION_MEASURE_UNIT,
    ecdProductionYear1: undefined,
    ecdProductionYear2: undefined,
    ecdProductionYear3: undefined,
    ecdElectricUnit: 'kWh',
    ecdElectricYear1: undefined,
    ecdElectricYear2: undefined,
    ecdElectricYear3: undefined,
    ecdThermalUnitFuel1: MP_DEFAULT_PRODUCTION_MEASURE_UNIT,
    ecdThermalUnitFuel2: MP_DEFAULT_PRODUCTION_MEASURE_UNIT,
    ecdThermalUnitFuel3: MP_DEFAULT_PRODUCTION_MEASURE_UNIT,
    ecdThermalFuel1Year1: undefined,
    ecdThermalFuel1Year2: undefined,
    ecdThermalFuel1Year3: undefined,
    ecdThermalFuel2Year1: undefined,
    ecdThermalFuel2Year2: undefined,
    ecdThermalFuel2Year3: undefined,
    ecdThermalFuel3Year1: undefined,
    ecdThermalFuel3Year2: undefined,
    ecdThermalFuel3Year3: undefined,
    ecdCalorificFuel1Year1: undefined,
    ecdCalorificFuel1Year2: undefined,
    ecdCalorificFuel1Year3: undefined,
    ecdCalorificFuel2Year1: undefined,
    ecdCalorificFuel2Year2: undefined,
    ecdCalorificFuel2Year3: undefined,
    ecdCalorificFuel3Year1: undefined,
    ecdCalorificFuel3Year2: undefined,
    ecdCalorificFuel3Year3: undefined,
    ecdTextareaNewUnits: '',
    wcdYear1: '',
    wcdYear2: '',
    wcdYear3: '',
    wcdProductionUnit: MP_DEFAULT_PRODUCTION_MEASURE_UNIT,
    wcdWaterUnit: 'Liters',
    wcdProductionYear1: undefined,
    wcdProductionYear2: undefined,
    wcdProductionYear3: undefined,
    wcdWaterYear1: undefined,
    wcdWaterYear2: undefined,
    wcdWaterYear3: undefined,
    reYear: '',
    ecdYearCascadeActive: true,
    isPersistedUnit: false,
    ecdYear1Options: [],
    ecdYear2Options: [],
    reSolarPhotovoltaic: undefined,
    reWind: undefined,
    reBiomass: undefined,
    reSolarThermal: undefined,
    reOthersUnit: 'kWh',
    reOthers: undefined,
    offsiteRenewablePower: undefined,
    measuresImplementedMpUnits: '',
    detailsOfRainWaterHarvestingMpUnits: '',
  };
}

export function hydrateMpOptionalNumber(value: unknown): MpOptionalNumber {
  if (value === null || value === undefined) return undefined;
  if (typeof value === 'string' && value.trim() === '') return undefined;
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) return undefined;
  return n;
}

function mpNumericFromRow(row: Record<string, unknown>, camelKey: string): MpOptionalNumber {
  const direct = row[camelKey];
  if (direct !== undefined && direct !== null && !(typeof direct === 'string' && direct.trim() === '')) {
    return hydrateMpOptionalNumber(direct);
  }
  const snakeKey = camelKey
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .replace(/Year(\d)$/i, 'year$1')
    .toLowerCase();
  return hydrateMpOptionalNumber(row[snakeKey]);
}

/** Build manufacturing unit state from deduped `process_mp_manufacturing_units` API rows. */
export function mapMpApiRowsToUnitRows(rawMpUnits: unknown[]): ManufacturingUnitRow[] {
  if (rawMpUnits.length === 0) return [makeManufacturingUnit()];
  const units = rawMpUnits.map((raw) => {
    const u = raw as Record<string, unknown>;
    const row = u;
    const mpDbId = coerceMpUnitDbId(
      row.processRenewMpManufacturingUnitId ?? row.process_renew_mp_manufacturing_unit_id
    );
    const yearHydration = hydrateEcdYearFieldsFromSaved({
      ecdYear1: u.ecdYear1 as string | undefined,
      ecdYear2: u.ecdYear2 as string | undefined,
      ecdYear3: u.ecdYear3 as string | undefined,
    });
    const unit: ManufacturingUnitRow = {
      id: mpDbId != null ? `mp-unit-db-${mpDbId}` : `${Date.now()}-${Math.random().toString(16).slice(2)}`,
      isOpen: false,
      unitName: String(u.unitName ?? u.unit_name ?? ''),
      renewableEnergyUtilization: renewableEnergyUtilizationFromApi(
        u.renewableEnergyUtilization ?? u.renewable_energy_utilization
      ) as RenewableEnergyUtilization,
      processMpManufacturingUnitId: mpDbId,
      ecdYear1: yearHydration?.ecdYear1 ?? String(u.ecdYear1 ?? ''),
      ecdYear2: yearHydration?.ecdYear2 ?? String(u.ecdYear2 ?? ''),
      ecdYear3: yearHydration?.ecdYear3 ?? String(u.ecdYear3 ?? ''),
      ecdProductionUnit: String(u.ecdProductionUnit ?? u.ecd_production_unit ?? MP_DEFAULT_PRODUCTION_MEASURE_UNIT),
      ecdProductionYear1: mpNumericFromRow(row, 'ecdProductionYear1'),
      ecdProductionYear2: mpNumericFromRow(row, 'ecdProductionYear2'),
      ecdProductionYear3: mpNumericFromRow(row, 'ecdProductionYear3'),
      ecdElectricUnit: String(u.ecdElectricUnit ?? u.ecd_electric_unit ?? 'kWh'),
      ecdElectricYear1: mpNumericFromRow(row, 'ecdElectricYear1'),
      ecdElectricYear2: mpNumericFromRow(row, 'ecdElectricYear2'),
      ecdElectricYear3: mpNumericFromRow(row, 'ecdElectricYear3'),
      ecdThermalUnitFuel1: String(u.ecdThermalUnitFuel1 ?? u.ecd_thermal_unit_fuel1 ?? MP_DEFAULT_PRODUCTION_MEASURE_UNIT),
      ecdThermalUnitFuel2: String(u.ecdThermalUnitFuel2 ?? u.ecd_thermal_unit_fuel2 ?? MP_DEFAULT_PRODUCTION_MEASURE_UNIT),
      ecdThermalUnitFuel3: String(u.ecdThermalUnitFuel3 ?? u.ecd_thermal_unit_fuel3 ?? MP_DEFAULT_PRODUCTION_MEASURE_UNIT),
      ecdThermalFuel1Year1: mpNumericFromRow(row, 'ecdThermalFuel1Year1'),
      ecdThermalFuel1Year2: mpNumericFromRow(row, 'ecdThermalFuel1Year2'),
      ecdThermalFuel1Year3: mpNumericFromRow(row, 'ecdThermalFuel1Year3'),
      ecdThermalFuel2Year1: mpNumericFromRow(row, 'ecdThermalFuel2Year1'),
      ecdThermalFuel2Year2: mpNumericFromRow(row, 'ecdThermalFuel2Year2'),
      ecdThermalFuel2Year3: mpNumericFromRow(row, 'ecdThermalFuel2Year3'),
      ecdThermalFuel3Year1: mpNumericFromRow(row, 'ecdThermalFuel3Year1'),
      ecdThermalFuel3Year2: mpNumericFromRow(row, 'ecdThermalFuel3Year2'),
      ecdThermalFuel3Year3: mpNumericFromRow(row, 'ecdThermalFuel3Year3'),
      ecdCalorificFuel1Year1: mpNumericFromRow(row, 'ecdCalorificFuel1Year1'),
      ecdCalorificFuel1Year2: mpNumericFromRow(row, 'ecdCalorificFuel1Year2'),
      ecdCalorificFuel1Year3: mpNumericFromRow(row, 'ecdCalorificFuel1Year3'),
      ecdCalorificFuel2Year1: mpNumericFromRow(row, 'ecdCalorificFuel2Year1'),
      ecdCalorificFuel2Year2: mpNumericFromRow(row, 'ecdCalorificFuel2Year2'),
      ecdCalorificFuel2Year3: mpNumericFromRow(row, 'ecdCalorificFuel2Year3'),
      ecdCalorificFuel3Year1: mpNumericFromRow(row, 'ecdCalorificFuel3Year1'),
      ecdCalorificFuel3Year2: mpNumericFromRow(row, 'ecdCalorificFuel3Year2'),
      ecdCalorificFuel3Year3: mpNumericFromRow(row, 'ecdCalorificFuel3Year3'),
      ecdTextareaNewUnits: String(u.ecdTextareaNewUnits ?? u.ecd_textarea_new_units ?? ''),
      wcdYear1: yearHydration?.ecdYear1 ?? String(u.wcdYear1 ?? u.ecdYear1 ?? ''),
      wcdYear2: yearHydration?.ecdYear2 ?? String(u.wcdYear2 ?? u.ecdYear2 ?? ''),
      wcdYear3: yearHydration?.ecdYear3 ?? String(u.wcdYear3 ?? u.ecdYear3 ?? ''),
      wcdProductionUnit: String(u.wcdProductionUnit ?? u.wcd_production_unit ?? MP_DEFAULT_PRODUCTION_MEASURE_UNIT),
      wcdWaterUnit: String(u.wcdWaterUnit ?? u.wcd_water_unit ?? 'Liters'),
      wcdProductionYear1: mpNumericFromRow(row, 'wcdProductionYear1'),
      wcdProductionYear2: mpNumericFromRow(row, 'wcdProductionYear2'),
      wcdProductionYear3: mpNumericFromRow(row, 'wcdProductionYear3'),
      wcdWaterYear1: mpNumericFromRow(row, 'wcdWaterYear1'),
      wcdWaterYear2: mpNumericFromRow(row, 'wcdWaterYear2'),
      wcdWaterYear3: mpNumericFromRow(row, 'wcdWaterYear3'),
      reYear: yearHydration?.reYear ?? String(u.reYear ?? u.re_year ?? u.ecdYear3 ?? ''),
      reSolarPhotovoltaic: mpNumericFromRow(row, 'reSolarPhotovoltaic'),
      reWind: mpNumericFromRow(row, 'reWind'),
      reBiomass: mpNumericFromRow(row, 'reBiomass'),
      reSolarThermal: mpNumericFromRow(row, 'reSolarThermal'),
      reOthersUnit: String(u.reOthersUnit ?? u.re_others_unit ?? 'kWh'),
      reOthers: mpNumericFromRow(row, 'reOthers'),
      offsiteRenewablePower: mpNumericFromRow(row, 'offsiteRenewablePower'),
      measuresImplementedMpUnits: String(u.measuresImplementedMpUnits ?? u.measures_implemented_mp_units ?? ''),
      detailsOfRainWaterHarvestingMpUnits: String(
        u.detailsOfRainWaterHarvestingMpUnits ?? u.details_of_rain_water_harvesting_mp_units ?? ''
      ),
      ecdYearCascadeActive: yearHydration?.ecdYearCascadeActive ?? false,
      isPersistedUnit: true,
      ecdYear1Options: yearHydration?.year1Options ?? [],
      ecdYear2Options: yearHydration?.year2Options ?? [],
    };
    return unit;
  });
  return units.length > 0 ? units : [makeManufacturingUnit()];
}

const mpDenominatorUnset = (d: MpOptionalNumber) => d === undefined || d === null;

export function mpFormatSpecificFromProduction(value: number, productionForYear: MpOptionalNumber): string {
  if (mpDenominatorUnset(productionForYear)) return '—';
  if (!Number.isFinite(value)) return '—';
  return format2(value);
}

export function mpFormatReductionFromProductions(
  value: number,
  p1: MpOptionalNumber,
  p2: MpOptionalNumber,
  p3: MpOptionalNumber
): string {
  if (mpDenominatorUnset(p1) && mpDenominatorUnset(p2) && mpDenominatorUnset(p3)) return '—';
  if (!Number.isFinite(value)) return '—';
  return format2(value);
}

export function mpAnyThermalInputsForYear(unit: ManufacturingUnitRow, year: 1 | 2 | 3): boolean {
  const f1 =
    year === 1 ? unit.ecdThermalFuel1Year1 : year === 2 ? unit.ecdThermalFuel1Year2 : unit.ecdThermalFuel1Year3;
  const f2 =
    year === 1 ? unit.ecdThermalFuel2Year1 : year === 2 ? unit.ecdThermalFuel2Year2 : unit.ecdThermalFuel2Year3;
  const f3 =
    year === 1 ? unit.ecdThermalFuel3Year1 : year === 2 ? unit.ecdThermalFuel3Year2 : unit.ecdThermalFuel3Year3;
  const c1 =
    year === 1 ? unit.ecdCalorificFuel1Year1 : year === 2 ? unit.ecdCalorificFuel1Year2 : unit.ecdCalorificFuel1Year3;
  const c2 =
    year === 1 ? unit.ecdCalorificFuel2Year1 : year === 2 ? unit.ecdCalorificFuel2Year2 : unit.ecdCalorificFuel2Year3;
  const c3 =
    year === 1 ? unit.ecdCalorificFuel3Year1 : year === 2 ? unit.ecdCalorificFuel3Year2 : unit.ecdCalorificFuel3Year3;
  return [f1, f2, f3, c1, c2, c3].some((v) => !mpDenominatorUnset(v));
}

export function mpFormatThermalTotal(value: number, unit: ManufacturingUnitRow, year: 1 | 2 | 3): string {
  if (!mpAnyThermalInputsForYear(unit, year)) return '—';
  if (!Number.isFinite(value)) return '—';
  return format2(value);
}

export function serializeMpOptionalNumericForApi(value: unknown): number | null {
  if (value === undefined || value === null) return null;
  const n = Number(value);
  if (!Number.isFinite(n)) return null;
  return Math.max(0, n);
}

export function mpNumericCellDisplay(value: unknown): string {
  if (value === undefined || value === null) return '';
  const n = Number(value);
  if (!Number.isFinite(n)) return '';
  const rounded = Math.round(n * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2);
}

/** Water Consumption Details — year columns have no year label in the header. */
export function formatMpWaterConsumptionTableYearHeader(_raw: string): string {
  return '';
}

/** Renewable Energy tables — value column has no year label in the header. */
export function formatMpRenewableEnergyTableYearHeader(_raw: string): string {
  return '';
}

const toFiniteNumber = (value: unknown) => {
  if (value === undefined || value === null) return 0;
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

const clampNonNegativeNumber = (value: unknown) => Math.max(0, toFiniteNumber(value));

export function parseOptionalMpNonNegative(raw: string): MpOptionalNumber {
  const p = parseOptionalEcdNumericInput(raw);
  return p === undefined ? undefined : clampNonNegativeNumber(p);
}

const safeDiv = (a: number, b: number) => {
  if (!b) return 0;
  if (!isFinite(a) || !isFinite(b)) return 0;
  return a / b;
};

const pctReduction = (base: number, now: number) => {
  if (!base) return 0;
  return ((base - now) / base) * 100;
};

export const reductionWithFallback = (base1: number, base2: number, current: number) => {
  if (base1 > 0) return pctReduction(base1, current);
  if (base2 > 0) return pctReduction(base2, current);
  return 0;
};

const format2 = (value: number) => {
  if (!Number.isFinite(value)) return '0.00';
  return value.toFixed(2);
};

export const roundTo = (value: number, digits = 4) => {
  if (!Number.isFinite(value)) return 0;
  return Number(value.toFixed(digits));
};

export function calcSpecificElec(u: ManufacturingUnitRow, year: 1 | 2 | 3) {
  const prod = year === 1 ? u.ecdProductionYear1 : year === 2 ? u.ecdProductionYear2 : u.ecdProductionYear3;
  const elec = year === 1 ? u.ecdElectricYear1 : year === 2 ? u.ecdElectricYear2 : u.ecdElectricYear3;
  return safeDiv(toFiniteNumber(elec), toFiniteNumber(prod));
}

export function calcTotalThermal(u: ManufacturingUnitRow, year: 1 | 2 | 3) {
  const f1 = year === 1 ? u.ecdThermalFuel1Year1 : year === 2 ? u.ecdThermalFuel1Year2 : u.ecdThermalFuel1Year3;
  const f2 = year === 1 ? u.ecdThermalFuel2Year1 : year === 2 ? u.ecdThermalFuel2Year2 : u.ecdThermalFuel2Year3;
  const f3 = year === 1 ? u.ecdThermalFuel3Year1 : year === 2 ? u.ecdThermalFuel3Year2 : u.ecdThermalFuel3Year3;
  const cv1 =
    year === 1 ? u.ecdCalorificFuel1Year1 : year === 2 ? u.ecdCalorificFuel1Year2 : u.ecdCalorificFuel1Year3;
  const cv2 =
    year === 1 ? u.ecdCalorificFuel2Year1 : year === 2 ? u.ecdCalorificFuel2Year2 : u.ecdCalorificFuel2Year3;
  const cv3 =
    year === 1 ? u.ecdCalorificFuel3Year1 : year === 2 ? u.ecdCalorificFuel3Year2 : u.ecdCalorificFuel3Year3;
  return (
    toFiniteNumber(f1) * toFiniteNumber(cv1) +
    toFiniteNumber(f2) * toFiniteNumber(cv2) +
    toFiniteNumber(f3) * toFiniteNumber(cv3)
  );
}

export function calcSpecificThermal(u: ManufacturingUnitRow, year: 1 | 2 | 3) {
  const prod = year === 1 ? u.ecdProductionYear1 : year === 2 ? u.ecdProductionYear2 : u.ecdProductionYear3;
  const total = calcTotalThermal(u, year);
  return safeDiv(total, toFiniteNumber(prod));
}

export function calcTotalEnergy(u: ManufacturingUnitRow, year: 1 | 2 | 3) {
  const elec = year === 1 ? u.ecdElectricYear1 : year === 2 ? u.ecdElectricYear2 : u.ecdElectricYear3;
  return toFiniteNumber(elec) * 2750 + calcTotalThermal(u, year);
}

export function calcOverallSec(u: ManufacturingUnitRow, year: 1 | 2 | 3) {
  const prod = year === 1 ? u.ecdProductionYear1 : year === 2 ? u.ecdProductionYear2 : u.ecdProductionYear3;
  return safeDiv(calcTotalEnergy(u, year), toFiniteNumber(prod));
}

export function calcSpecificWater(u: ManufacturingUnitRow, year: 1 | 2 | 3) {
  const prod = year === 1 ? u.wcdProductionYear1 : year === 2 ? u.wcdProductionYear2 : u.wcdProductionYear3;
  const water = year === 1 ? u.wcdWaterYear1 : year === 2 ? u.wcdWaterYear2 : u.wcdWaterYear3;
  return safeDiv(toFiniteNumber(water), toFiniteNumber(prod));
}

export function isRenewableYes(val: RenewableEnergyUtilization) {
  return isRenewableEnergyUtilizationYes(val);
}

export function joinMeasuresFromUnits(units: ManufacturingUnitRow[]): string {
  return units
    .map((unit) => (unit.measuresImplementedMpUnits || '').trim())
    .filter(Boolean)
    .join('\n\n')
    .trim();
}

export function joinRainWaterFromUnits(units: ManufacturingUnitRow[]): string {
  return units
    .map((unit) => (unit.detailsOfRainWaterHarvestingMpUnits || '').trim())
    .filter(Boolean)
    .join('\n\n')
    .trim();
}

export function coerceMpUnitDbId(value: unknown): number | undefined {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return undefined;
  return n;
}

export function isMpUnitSaveCandidate(u: ManufacturingUnitRow): boolean {
  if (u.unitName.trim()) return true;
  if (u.measuresImplementedMpUnits.trim() || u.detailsOfRainWaterHarvestingMpUnits.trim()) return true;
  if (u.ecdTextareaNewUnits.trim()) return true;
  if (u.ecdYear1.trim() || u.ecdYear2.trim() || u.ecdYear3.trim()) return true;
  if (u.wcdYear1.trim() || u.wcdYear2.trim() || u.wcdYear3.trim()) return true;
  if (u.reYear.trim()) return true;

  const numericFields: MpOptionalNumber[] = [
    u.ecdProductionYear1,
    u.ecdProductionYear2,
    u.ecdProductionYear3,
    u.ecdElectricYear1,
    u.ecdElectricYear2,
    u.ecdElectricYear3,
    u.ecdThermalFuel1Year1,
    u.ecdThermalFuel1Year2,
    u.ecdThermalFuel1Year3,
    u.ecdThermalFuel2Year1,
    u.ecdThermalFuel2Year2,
    u.ecdThermalFuel2Year3,
    u.ecdThermalFuel3Year1,
    u.ecdThermalFuel3Year2,
    u.ecdThermalFuel3Year3,
    u.ecdCalorificFuel1Year1,
    u.ecdCalorificFuel1Year2,
    u.ecdCalorificFuel1Year3,
    u.ecdCalorificFuel2Year1,
    u.ecdCalorificFuel2Year2,
    u.ecdCalorificFuel2Year3,
    u.ecdCalorificFuel3Year1,
    u.ecdCalorificFuel3Year2,
    u.ecdCalorificFuel3Year3,
    u.wcdProductionYear1,
    u.wcdProductionYear2,
    u.wcdProductionYear3,
    u.wcdWaterYear1,
    u.wcdWaterYear2,
    u.wcdWaterYear3,
    u.reSolarPhotovoltaic,
    u.reWind,
    u.reBiomass,
    u.reSolarThermal,
    u.reOthers,
    u.offsiteRenewablePower,
  ];
  return numericFields.some((value) => value !== undefined && value !== null);
}

export function collectMpUnitDeleteIds(
  rawServerRows: unknown[],
  currentUnits: ManufacturingUnitRow[]
): number[] {
  const prevIds = new Set<number>();
  for (const row of rawServerRows) {
    const r = row as Record<string, unknown>;
    const id = coerceMpUnitDbId(
      r.processRenewMpManufacturingUnitId ?? r.process_renew_mp_manufacturing_unit_id
    );
    if (id != null) prevIds.add(id);
  }
  const keepIds = new Set<number>();
  for (const u of currentUnits) {
    const id = coerceMpUnitDbId(u.processMpManufacturingUnitId);
    if (id != null) keepIds.add(id);
  }
  return [...prevIds].filter((id) => !keepIds.has(id));
}

export function buildMpUnitSubmitPayload(
  u: ManufacturingUnitRow,
  urnNo: string,
  opts?: { forRenew?: boolean }
): ProcessMpManufacturingUnitDto {
  const overallSecY1 = calcOverallSec(u, 1);
  const overallSecY2 = calcOverallSec(u, 2);
  const overallSecY3 = calcOverallSec(u, 3);
  const reductionOverallSec = reductionWithFallback(overallSecY1, overallSecY2, overallSecY3);

  const swcY1 = calcSpecificWater(u, 1);
  const swcY2 = calcSpecificWater(u, 2);
  const swcY3 = calcSpecificWater(u, 3);
  const reductionSwc = reductionWithFallback(swcY1, swcY2, swcY3);

  const renewableApi = renewableEnergyUtilizationToApi(u.renewableEnergyUtilization);
  const renewableNo = renewableApi === '2';

  return {
    urnNo,
    unitName: u.unitName,
    renewableEnergyUtilization: renewableApi,
    ...(coerceMpUnitDbId(u.processMpManufacturingUnitId) != null
      ? { processMpManufacturingUnitId: coerceMpUnitDbId(u.processMpManufacturingUnitId) }
      : {}),
    ecdYear1: u.ecdYear1,
    ecdYear2: u.ecdYear2,
    ecdYear3: u.ecdYear3,
    ecdProductionUnit: u.ecdProductionUnit,
    ecdProductionYear1: serializeMpOptionalNumericForApi(u.ecdProductionYear1),
    ecdProductionYear2: serializeMpOptionalNumericForApi(u.ecdProductionYear2),
    ecdProductionYear3: serializeMpOptionalNumericForApi(u.ecdProductionYear3),
    ecdElectricUnit: u.ecdElectricUnit,
    ecdElectricYear1: serializeMpOptionalNumericForApi(u.ecdElectricYear1),
    ecdElectricYear2: serializeMpOptionalNumericForApi(u.ecdElectricYear2),
    ecdElectricYear3: serializeMpOptionalNumericForApi(u.ecdElectricYear3),
    ecdThermalUnitFuel1: u.ecdThermalUnitFuel1,
    ecdThermalUnitFuel2: u.ecdThermalUnitFuel2,
    ecdThermalUnitFuel3: u.ecdThermalUnitFuel3,
    ecdThermalFuel1Year1: serializeMpOptionalNumericForApi(u.ecdThermalFuel1Year1),
    ecdThermalFuel1Year2: serializeMpOptionalNumericForApi(u.ecdThermalFuel1Year2),
    ecdThermalFuel1Year3: serializeMpOptionalNumericForApi(u.ecdThermalFuel1Year3),
    ecdThermalFuel2Year1: serializeMpOptionalNumericForApi(u.ecdThermalFuel2Year1),
    ecdThermalFuel2Year2: serializeMpOptionalNumericForApi(u.ecdThermalFuel2Year2),
    ecdThermalFuel2Year3: serializeMpOptionalNumericForApi(u.ecdThermalFuel2Year3),
    ecdThermalFuel3Year1: serializeMpOptionalNumericForApi(u.ecdThermalFuel3Year1),
    ecdThermalFuel3Year2: serializeMpOptionalNumericForApi(u.ecdThermalFuel3Year2),
    ecdThermalFuel3Year3: serializeMpOptionalNumericForApi(u.ecdThermalFuel3Year3),
    ecdCalorificFuel1Year1: serializeMpOptionalNumericForApi(u.ecdCalorificFuel1Year1),
    ecdCalorificFuel1Year2: serializeMpOptionalNumericForApi(u.ecdCalorificFuel1Year2),
    ecdCalorificFuel1Year3: serializeMpOptionalNumericForApi(u.ecdCalorificFuel1Year3),
    ecdCalorificFuel2Year1: serializeMpOptionalNumericForApi(u.ecdCalorificFuel2Year1),
    ecdCalorificFuel2Year2: serializeMpOptionalNumericForApi(u.ecdCalorificFuel2Year2),
    ecdCalorificFuel2Year3: serializeMpOptionalNumericForApi(u.ecdCalorificFuel2Year3),
    ecdCalorificFuel3Year1: serializeMpOptionalNumericForApi(u.ecdCalorificFuel3Year1),
    ecdCalorificFuel3Year2: serializeMpOptionalNumericForApi(u.ecdCalorificFuel3Year2),
    ecdCalorificFuel3Year3: serializeMpOptionalNumericForApi(u.ecdCalorificFuel3Year3),
    ecdTextareaNewUnits: u.ecdTextareaNewUnits,
    wcdYear1: u.ecdYear1,
    wcdYear2: u.ecdYear2,
    wcdYear3: u.ecdYear3,
    wcdProductionUnit: u.wcdProductionUnit,
    wcdWaterUnit: u.wcdWaterUnit,
    wcdProductionYear1: serializeMpOptionalNumericForApi(u.wcdProductionYear1),
    wcdProductionYear2: serializeMpOptionalNumericForApi(u.wcdProductionYear2),
    wcdProductionYear3: serializeMpOptionalNumericForApi(u.wcdProductionYear3),
    wcdWaterYear1: serializeMpOptionalNumericForApi(u.wcdWaterYear1),
    wcdWaterYear2: serializeMpOptionalNumericForApi(u.wcdWaterYear2),
    wcdWaterYear3: serializeMpOptionalNumericForApi(u.wcdWaterYear3),
    reYear: u.ecdYear3 || u.reYear,
    reSolarPhotovoltaic: renewableNo ? 0 : serializeMpOptionalNumericForApi(u.reSolarPhotovoltaic),
    reWind: renewableNo ? 0 : serializeMpOptionalNumericForApi(u.reWind),
    reBiomass: renewableNo ? 0 : serializeMpOptionalNumericForApi(u.reBiomass),
    reSolarThermal: renewableNo ? 0 : serializeMpOptionalNumericForApi(u.reSolarThermal),
    reOthersUnit: renewableNo ? 'kWh' : u.reOthersUnit || 'kWh',
    reOthers: renewableNo ? 0 : serializeMpOptionalNumericForApi(u.reOthers),
    offsiteRenewablePower: renewableNo ? 0 : serializeMpOptionalNumericForApi(u.offsiteRenewablePower),
    processMpManufacturingUnitStatus: 1,
    calculateBulkSec: roundTo(reductionOverallSec, 4),
    calculateBulkSwc: roundTo(reductionSwc, 4),
    calculateBulkSecMultipled: String(roundTo(reductionOverallSec * toFiniteNumber(u.ecdProductionYear3), 4)),
    calculateBulkSwcMultipled: String(roundTo(reductionSwc * toFiniteNumber(u.wcdProductionYear3), 4)),
    measuresImplementedMpUnits: u.measuresImplementedMpUnits,
    detailsOfRainWaterHarvestingMpUnits: u.detailsOfRainWaterHarvestingMpUnits,
  };
}

export function applyEcdYear3ChangeToUnit(current: ManufacturingUnitRow, value: string): ManufacturingUnitRow {
  if (!value.trim()) {
    return {
      ...current,
      ecdYear3: '',
      ecdYear2: '',
      ecdYear1: '',
      wcdYear3: '',
      wcdYear2: '',
      wcdYear1: '',
      reYear: '',
      ecdYearCascadeActive: true,
      ecdYear1Options: [],
      ecdYear2Options: [],
    };
  }
  const cascade = applyEcdYear3Cascade(value);
  if (!cascade) return current;
  return {
    ...current,
    ecdYear3: cascade.ecdYear3,
    ecdYear2: cascade.ecdYear2,
    ecdYear1: cascade.ecdYear1,
    wcdYear3: cascade.ecdYear3,
    wcdYear2: cascade.ecdYear2,
    wcdYear1: cascade.ecdYear1,
    reYear: cascade.reYear,
    ecdYearCascadeActive: true,
    isPersistedUnit: false,
    ecdYear1Options: cascade.year1Options,
    ecdYear2Options: cascade.year2Options,
  };
}

export function applyEcdYear2ChangeToUnit(current: ManufacturingUnitRow, value: string): ManufacturingUnitRow {
  if (!current.ecdYear3) return current;
  if (!value.trim()) {
    return {
      ...current,
      ecdYear2: '',
      ecdYear1: '',
      wcdYear2: '',
      wcdYear1: '',
      ecdYearCascadeActive: true,
    };
  }
  const cascade = applyEcdYear2Cascade(value, current.ecdYear3);
  if (!cascade) return current;
  return {
    ...current,
    ecdYear2: cascade.ecdYear2,
    ecdYear1: cascade.ecdYear1,
    wcdYear2: cascade.ecdYear2,
    wcdYear1: cascade.ecdYear1,
    ecdYearCascadeActive: true,
    isPersistedUnit: false,
    ecdYear1Options: cascade.year1Options,
  };
}

export function applyEcdYear1ChangeToUnit(current: ManufacturingUnitRow, value: string): ManufacturingUnitRow {
  if (!current.ecdYear3 || !current.ecdYear2) return current;
  const y2 = Number.parseInt(current.ecdYear2, 10);
  let y1 = Number.parseInt(value, 10);
  let ecdYear1 = value;
  if (Number.isFinite(y2) && Number.isFinite(y1) && y1 >= y2) {
    y1 = y2 - 1;
    ecdYear1 = String(y1);
  }
  return {
    ...current,
    ecdYear1,
    wcdYear1: ecdYear1,
    ecdYearCascadeActive: true,
    isPersistedUnit: false,
    ecdYear1Options: Number.isFinite(y2)
      ? getEcdYear1OptionsForYear2(current.ecdYear2)
      : current.ecdYear1Options,
  };
}
