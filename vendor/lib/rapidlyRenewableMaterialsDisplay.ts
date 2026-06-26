export const RAPIDLY_RENEWABLE_MATERIALS_INTENT_PARAGRAPHS = [
  'Encourage the use of rapidly renewable materials in manufacturing process to reduce deforestation.',
  'Rapidly renewable materials are agricultural products that take 10 years or less to harvest.',
] as const;

/** Full intent copy (both paragraphs). */
export const RAPIDLY_RENEWABLE_MATERIALS_INTENT_TEXT =
  RAPIDLY_RENEWABLE_MATERIALS_INTENT_PARAGRAPHS.join('\n\n');

export const RAPIDLY_RENEWABLE_MATERIALS_INTRO_DESCRIPTION =
  'Provide the raw materials consumption and rapidly renewable materials details for the last one year.';

export const RAPIDLY_RENEWABLE_MATERIALS_PARAMETER_LABELS = {
  totalRawMaterialUsed: 'Total Quantity of Raw Materials Used',
  totalRapidlyRenewableMaterialsUsed: 'Total Quantity of Rapidly Renewable Materials Used',
  percentageRapidlyRenewableMaterials:
    'Percentage of Rapidly Renewable Materials (Total Quantity of Rapidly Renewable Materials Used / Total Quantity of Raw Materials Used)',
} as const;

import {
  RAW_MATERIALS_MEASUREMENT_UNIT_OPTIONS,
  isRawMaterialsMeasurementUnitValue,
} from './rawMaterialsMeasurementUnits';

export const RAPIDLY_RENEWABLE_MATERIALS_UNIT_OPTIONS = RAW_MATERIALS_MEASUREMENT_UNIT_OPTIONS;

/** Default measurement unit for new rapidly renewable manufacturing unit rows (KG). */
export const RAPIDLY_RENEWABLE_MATERIALS_DEFAULT_UNIT = 2;

export function resolveRapidlyRenewableMeasurementUnit(value: unknown): number {
  if (value === null || value === undefined || value === '' || value === 0 || value === '0') {
    return RAPIDLY_RENEWABLE_MATERIALS_DEFAULT_UNIT;
  }
  const numeric = Number(value);
  if (isRawMaterialsMeasurementUnitValue(numeric)) return numeric;
  return RAPIDLY_RENEWABLE_MATERIALS_DEFAULT_UNIT;
}

export const RAPIDLY_RENEWABLE_MATERIALS_EXEMPLARY_PERFORMANCE_TEXT =
  'This credit is not eligible for exemplary performance under Innovation Credit.';
