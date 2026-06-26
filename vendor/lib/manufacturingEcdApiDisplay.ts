/** Energy Consumption Details row 3/4 — live calc from rows 1/2 (backend-aligned) + API read after save. */

export type EnergyConsumptionYearValues = {
  year1?: number | string | null;
  year2?: number | string | null;
  year3?: number | string | null;
  year_1?: number | string | null;
  year_2?: number | string | null;
  year_3?: number | string | null;
};

export type EnergyConsumptionDetails = {
  specificElectricalEnergyConsumption?: EnergyConsumptionYearValues;
  specific_electrical_energy_consumption?: EnergyConsumptionYearValues;
  reductionInSpecificElectricalEnergyConsumption?: EnergyConsumptionYearValues;
  reduction_in_specific_electrical_energy_consumption?: EnergyConsumptionYearValues;
  specificWaterConsumption?: EnergyConsumptionYearValues;
  specific_water_consumption?: EnergyConsumptionYearValues;
  reductionInSpecificWaterConsumption?: EnergyConsumptionYearValues;
  reduction_in_specific_water_consumption?: EnergyConsumptionYearValues;
};

export type MpUnitEcdApiFields = {
  energyConsumptionDetails?: EnergyConsumptionDetails | null;
  energy_consumption_details?: EnergyConsumptionDetails | null;
  calculateBulkSec?: number | string | null;
  calculate_bulk_sec?: number | string | null;
  calculateBulkSecMultipled?: string | null;
  calculate_bulk_sec_multipled?: string | null;
  calculateBulkSwc?: number | string | null;
  calculate_bulk_swc?: number | string | null;
  calculateBulkSwcMultipled?: string | null;
  calculate_bulk_swc_multipled?: string | null;
};

export type MpUnitEcdLiveInputs = {
  ecdProductionYear1?: number | null;
  ecdProductionYear2?: number | null;
  ecdProductionYear3?: number | null;
  ecdElectricYear1?: number | null;
  ecdElectricYear2?: number | null;
  ecdElectricYear3?: number | null;
  ecdElectricUnit?: string;
};

export type MpUnitThermalLiveInputs = MpUnitEcdLiveInputs & {
  ecdThermalFuel1Year1?: number | null;
  ecdThermalFuel1Year2?: number | null;
  ecdThermalFuel1Year3?: number | null;
  ecdThermalFuel2Year1?: number | null;
  ecdThermalFuel2Year2?: number | null;
  ecdThermalFuel2Year3?: number | null;
  ecdThermalFuel3Year1?: number | null;
  ecdThermalFuel3Year2?: number | null;
  ecdThermalFuel3Year3?: number | null;
  ecdCalorificFuel1Year1?: number | null;
  ecdCalorificFuel1Year2?: number | null;
  ecdCalorificFuel1Year3?: number | null;
  ecdCalorificFuel2Year1?: number | null;
  ecdCalorificFuel2Year2?: number | null;
  ecdCalorificFuel2Year3?: number | null;
  ecdCalorificFuel3Year1?: number | null;
  ecdCalorificFuel3Year2?: number | null;
  ecdCalorificFuel3Year3?: number | null;
};

export type MpUnitWcdLiveInputs = {
  wcdProductionYear1?: number | null;
  wcdProductionYear2?: number | null;
  wcdProductionYear3?: number | null;
  wcdWaterYear1?: number | null;
  wcdWaterYear2?: number | null;
  wcdWaterYear3?: number | null;
};

function isUnset(v: unknown): boolean {
  return v === undefined || v === null;
}

function toNum(v: unknown): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

export function toKwh(value: number, unit: string): number {
  const u = (unit || '').toLowerCase();
  if (u === 'mwh') return value * 1000;
  return value;
}

function calcSecRaw(elec: unknown, prod: unknown): number | null {
  if (isUnset(prod)) return null;
  const p = toNum(prod);
  if (p <= 0) return null;
  // SEC is shown in the row-2 electricity unit per production unit (e.g. MWh/M³).
  return toNum(elec) / p;
}

/** Row 3 live from rows 1/2 — SEC to 2dp (matches backend / calculateBulkSecMultipled). */
export function computeSpecificElectricalSecDisplayFromInputs(
  unit: MpUnitEcdLiveInputs
): [string, string, string] {
  const cell = (elec: unknown, prod: unknown) => {
    const sec = calcSecRaw(elec, prod);
    if (sec == null) return '—';
    return formatApiCalc2(sec);
  };
  return [
    cell(unit.ecdElectricYear1, unit.ecdProductionYear1),
    cell(unit.ecdElectricYear2, unit.ecdProductionYear2),
    cell(unit.ecdElectricYear3, unit.ecdProductionYear3),
  ];
}

/** Row 4 live — [(Year1 − Year3) / Year1] × 100 using displayed Row 3 values (2dp). */
export function computeReductionInSpecificElectricalSecYear1FromInputs(
  unit: MpUnitEcdLiveInputs
): string {
  const [y1, , y3] = computeSpecificElectricalSecDisplayFromInputs(unit);
  if (isUnset(unit.ecdProductionYear1) && isUnset(unit.ecdProductionYear2) && isUnset(unit.ecdProductionYear3)) {
    return '—';
  }
  return computeReductionPctFromDisplayedRow12Pair(y1, y3);
}

function thermalYearVal(
  unit: MpUnitThermalLiveInputs,
  fuelKey: 'ecdThermalFuel1' | 'ecdThermalFuel2' | 'ecdThermalFuel3',
  calKey: 'ecdCalorificFuel1' | 'ecdCalorificFuel2' | 'ecdCalorificFuel3',
  year: 1 | 2 | 3
): { fuel: unknown; cal: unknown } {
  const suffix = year === 1 ? 'Year1' : year === 2 ? 'Year2' : 'Year3';
  return {
    fuel: unit[`${fuelKey}${suffix}` as keyof MpUnitThermalLiveInputs],
    cal: unit[`${calKey}${suffix}` as keyof MpUnitThermalLiveInputs],
  };
}

function calcTotalThermalRaw(unit: MpUnitThermalLiveInputs, year: 1 | 2 | 3): number {
  const fuels: Array<['ecdThermalFuel1', 'ecdCalorificFuel1'] | ['ecdThermalFuel2', 'ecdCalorificFuel2'] | ['ecdThermalFuel3', 'ecdCalorificFuel3']> = [
    ['ecdThermalFuel1', 'ecdCalorificFuel1'],
    ['ecdThermalFuel2', 'ecdCalorificFuel2'],
    ['ecdThermalFuel3', 'ecdCalorificFuel3'],
  ];
  return fuels.reduce((sum, [fuelKey, calKey]) => {
    const { fuel, cal } = thermalYearVal(unit, fuelKey, calKey, year);
    return sum + toNum(fuel) * toNum(cal);
  }, 0);
}

function productionForYear(unit: MpUnitEcdLiveInputs, year: 1 | 2 | 3): unknown {
  if (year === 1) return unit.ecdProductionYear1;
  if (year === 2) return unit.ecdProductionYear2;
  return unit.ecdProductionYear3;
}

/** Row 12 live — STC to 2dp from rows 5–10 and production (row 1). */
export function computeSpecificThermalSecDisplayFromInputs(
  unit: MpUnitThermalLiveInputs
): [string, string, string] {
  const cell = (year: 1 | 2 | 3) => {
    const prod = productionForYear(unit, year);
    if (isUnset(prod)) return '—';
    const p = toNum(prod);
    if (p <= 0) return '—';
    return formatApiCalc2(calcTotalThermalRaw(unit, year) / p);
  };
  return [cell(1), cell(2), cell(3)];
}

/** Row 13 live — same rules as row 4, using displayed Row 12 values (2dp). */
export function computeReductionInSpecificThermalSecYear1FromInputs(
  unit: MpUnitThermalLiveInputs
): string {
  const [y1, , y3] = computeSpecificThermalSecDisplayFromInputs(unit);
  if (isUnset(unit.ecdProductionYear1) && isUnset(unit.ecdProductionYear2) && isUnset(unit.ecdProductionYear3)) {
    return '—';
  }
  return computeReductionPctFromDisplayedRow12Pair(y1, y3);
}

function calcSwcRaw(water: unknown, prod: unknown): number | null {
  if (isUnset(prod)) return null;
  const p = toNum(prod);
  if (p <= 0) return null;
  return toNum(water) / p;
}

/** Water row 3 live — SWC to 2dp from rows 1/2. */
export function computeSpecificWaterSecDisplayFromInputs(
  unit: MpUnitWcdLiveInputs
): [string, string, string] {
  const cell = (water: unknown, prod: unknown) => {
    const swc = calcSwcRaw(water, prod);
    if (swc == null) return '—';
    return formatApiCalc2(swc);
  };
  return [
    cell(unit.wcdWaterYear1, unit.wcdProductionYear1),
    cell(unit.wcdWaterYear2, unit.wcdProductionYear2),
    cell(unit.wcdWaterYear3, unit.wcdProductionYear3),
  ];
}

/** Water row 4 live — [(Year1 − Year3) / Year1] × 100 using displayed row 3 values (2dp). */
export function computeReductionInSpecificWaterSecYear1FromInputs(
  unit: MpUnitWcdLiveInputs
): string {
  const [y1, , y3] = computeSpecificWaterSecDisplayFromInputs(unit);
  if (isUnset(unit.wcdProductionYear1) && isUnset(unit.wcdProductionYear2) && isUnset(unit.wcdProductionYear3)) {
    return '—';
  }
  return computeReductionPctFromDisplayedRow12Pair(y1, y3);
}

export type MpUnitHazardousWasteLiveInputs = {
  hazardousWasteProductionYear1?: number | null;
  hazardousWasteProductionYear2?: number | null;
  hazardousWasteProductionYear3?: number | null;
  hazardousWasteQuantityYear1?: number | null;
  hazardousWasteQuantityYear2?: number | null;
  hazardousWasteQuantityYear3?: number | null;
};

export type MpUnitNonHazardousWasteLiveInputs = {
  nonHazardousWasteProductionYear1?: number | null;
  nonHazardousWasteProductionYear2?: number | null;
  nonHazardousWasteProductionYear3?: number | null;
  nonHazardousWasteWaterYear1?: number | null;
  nonHazardousWasteWaterYear2?: number | null;
  nonHazardousWasteWaterYear3?: number | null;
};

function calcWasteSpecRaw(qty: unknown, prod: unknown): number | null {
  if (isUnset(prod)) return null;
  const p = toNum(prod);
  if (p <= 0) return null;
  return toNum(qty) / p;
}

/** Hazardous waste row 3 — specific disposal to 2dp from rows 1/2. */
export function computeSpecificHazardousWasteDisplayFromInputs(
  unit: MpUnitHazardousWasteLiveInputs
): [string, string, string] {
  const cell = (qty: unknown, prod: unknown) => {
    const spec = calcWasteSpecRaw(qty, prod);
    if (spec == null) return '—';
    return formatApiCalc2(spec);
  };
  return [
    cell(unit.hazardousWasteQuantityYear1, unit.hazardousWasteProductionYear1),
    cell(unit.hazardousWasteQuantityYear2, unit.hazardousWasteProductionYear2),
    cell(unit.hazardousWasteQuantityYear3, unit.hazardousWasteProductionYear3),
  ];
}

/** Hazardous waste row 4 — [(Year1 − Year3) / Year1] × 100 using displayed row 3 values (2dp). */
export function computeReductionInSpecificHazardousWasteYear1FromInputs(
  unit: MpUnitHazardousWasteLiveInputs
): string {
  const [y1, , y3] = computeSpecificHazardousWasteDisplayFromInputs(unit);
  if (
    isUnset(unit.hazardousWasteProductionYear1) &&
    isUnset(unit.hazardousWasteProductionYear2) &&
    isUnset(unit.hazardousWasteProductionYear3)
  ) {
    return '—';
  }
  return computeReductionPctFromDisplayedRow12Pair(y1, y3);
}

/** Non-hazardous waste row 3 — specific disposal to 2dp from rows 1/2. */
export function computeSpecificNonHazardousWasteDisplayFromInputs(
  unit: MpUnitNonHazardousWasteLiveInputs
): [string, string, string] {
  const cell = (qty: unknown, prod: unknown) => {
    const spec = calcWasteSpecRaw(qty, prod);
    if (spec == null) return '—';
    return formatApiCalc2(spec);
  };
  return [
    cell(unit.nonHazardousWasteWaterYear1, unit.nonHazardousWasteProductionYear1),
    cell(unit.nonHazardousWasteWaterYear2, unit.nonHazardousWasteProductionYear2),
    cell(unit.nonHazardousWasteWaterYear3, unit.nonHazardousWasteProductionYear3),
  ];
}

/** Non-hazardous waste row 4 — same rules as hazardous row 4. */
export function computeReductionInSpecificNonHazardousWasteYear1FromInputs(
  unit: MpUnitNonHazardousWasteLiveInputs
): string {
  const [y1, , y3] = computeSpecificNonHazardousWasteDisplayFromInputs(unit);
  if (
    isUnset(unit.nonHazardousWasteProductionYear1) &&
    isUnset(unit.nonHazardousWasteProductionYear2) &&
    isUnset(unit.nonHazardousWasteProductionYear3)
  ) {
    return '—';
  }
  return computeReductionPctFromDisplayedRow12Pair(y1, y3);
}

export function parseWasteReductionDisplayToNumber(display: string): number {
  if (display === '—') return 0;
  const n = Number(display);
  return Number.isFinite(n) ? n : 0;
}

/** [(Year1 − Year3) / Year1] × 100 from 2dp row-12/row-3 cells. */
function computeReductionPctFromDisplayedRow12Pair(
  year1Display: string,
  year3Display: string
): string {
  const base = numOrNull(year1Display === '—' ? null : year1Display);
  const current = numOrNull(year3Display === '—' ? null : year3Display);
  if (base == null || base <= 0 || current == null) return '—';
  const pct = ((base - current) / base) * 100;
  if (!Number.isFinite(pct)) return '—';
  return formatApiCalc2(pct);
}

function numOrNull(v: unknown): number | null {
  if (v == null || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function formatApiCalc2(v: number | null): string {
  if (v == null) return '—';
  return v.toFixed(2);
}

function yearVal(values: EnergyConsumptionYearValues | undefined, year: 1 | 2 | 3): number | null {
  if (!values) return null;
  if (year === 1) return numOrNull(values.year1 ?? values.year_1);
  if (year === 2) return numOrNull(values.year2 ?? values.year_2);
  return numOrNull(values.year3 ?? values.year_3);
}

function energyDetails(unit: MpUnitEcdApiFields): EnergyConsumptionDetails | undefined {
  const raw = unit.energyConsumptionDetails ?? unit.energy_consumption_details;
  if (!raw || typeof raw !== 'object') return undefined;
  return raw;
}

/** Row 3 from API (after save). Prefer {@link computeSpecificElectricalSecDisplayFromInputs} while editing. */
export function readSpecificElectricalSecDisplay(
  unit: MpUnitEcdApiFields
): [string, string, string] {
  const details = energyDetails(unit);
  const sec =
    details?.specificElectricalEnergyConsumption ??
    details?.specific_electrical_energy_consumption;

  if (sec) {
    return [
      formatApiCalc2(yearVal(sec, 1)),
      formatApiCalc2(yearVal(sec, 2)),
      formatApiCalc2(yearVal(sec, 3)),
    ];
  }

  const multiplied = String(
    unit.calculateBulkSecMultipled ?? unit.calculate_bulk_sec_multipled ?? ''
  ).trim();
  if (multiplied.includes(',')) {
    const parts = multiplied.split(',').map((p) => p.trim());
    return [
      formatApiCalc2(numOrNull(parts[0])),
      formatApiCalc2(numOrNull(parts[1])),
      formatApiCalc2(numOrNull(parts[2])),
    ];
  }

  return ['—', '—', '—'];
}

/** Row 4 from API (after save). Prefer {@link computeReductionInSpecificElectricalSecYear1FromInputs} while editing. */
export function readReductionInSpecificElectricalSecYear1Display(unit: MpUnitEcdApiFields): string {
  const details = energyDetails(unit);
  const red =
    details?.reductionInSpecificElectricalEnergyConsumption ??
    details?.reduction_in_specific_electrical_energy_consumption;

  const fromNested = yearVal(red, 1);
  if (fromNested != null) return formatApiCalc2(fromNested);

  const bulk = numOrNull(unit.calculateBulkSec ?? unit.calculate_bulk_sec);
  if (bulk != null) return formatApiCalc2(bulk);

  return '—';
}

/** Water row 3 from API — do not recalculate in the browser. */
export function readSpecificWaterSecDisplay(unit: MpUnitEcdApiFields): [string, string, string] {
  const details = energyDetails(unit);
  const swc =
    details?.specificWaterConsumption ?? details?.specific_water_consumption;

  if (swc) {
    return [
      formatApiCalc2(yearVal(swc, 1)),
      formatApiCalc2(yearVal(swc, 2)),
      formatApiCalc2(yearVal(swc, 3)),
    ];
  }

  const multiplied = String(
    unit.calculateBulkSwcMultipled ?? unit.calculate_bulk_swc_multipled ?? ''
  ).trim();
  if (multiplied.includes(',')) {
    const parts = multiplied.split(',').map((p) => p.trim());
    return [
      formatApiCalc2(numOrNull(parts[0])),
      formatApiCalc2(numOrNull(parts[1])),
      formatApiCalc2(numOrNull(parts[2])),
    ];
  }

  return ['—', '—', '—'];
}

/** Water row 4 from API (Year 1 column only) — do not recalculate in the browser. */
export function readReductionInSpecificWaterSecYear1Display(unit: MpUnitEcdApiFields): string {
  const details = energyDetails(unit);
  const red =
    details?.reductionInSpecificWaterConsumption ??
    details?.reduction_in_specific_water_consumption;

  const fromNested = yearVal(red, 1);
  if (fromNested != null) return formatApiCalc2(fromNested);

  const bulk = numOrNull(unit.calculateBulkSwc ?? unit.calculate_bulk_swc);
  if (bulk != null) return formatApiCalc2(bulk);

  return '—';
}

export function parseEnergyConsumptionDetails(raw: unknown): EnergyConsumptionDetails | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  return raw as EnergyConsumptionDetails;
}

export function parseCalculateBulkSec(raw: unknown): number | null {
  return numOrNull(raw);
}

export function parseCalculateBulkSecMultipled(raw: unknown): string | undefined {
  const s = String(raw ?? '').trim();
  return s || undefined;
}

export function parseCalculateBulkSwc(raw: unknown): number | null {
  return numOrNull(raw);
}

export function parseCalculateBulkSwcMultipled(raw: unknown): string | undefined {
  const s = String(raw ?? '').trim();
  return s || undefined;
}
