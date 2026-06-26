export const REGIONAL_MATERIALS_INTRO_DESCRIPTION =
  'Provide the raw materials consumption and regional materials details for the last one year.';

export const REGIONAL_MATERIALS_PARAMETER_LABELS = {
  totalRawMaterialUsed: 'Total Quantity of Raw Materials Used',
  totalRegionalMaterialsUsed: 'Total Quantity of Regional Materials Used',
  percentageRegionalMaterials:
    'Percentage of Regional Materials (Total Quantity of Regional Materials Used / Total Quantity of Raw Materials Used)',
} as const;

import { RAW_MATERIALS_MEASUREMENT_UNIT_OPTIONS } from './rawMaterialsMeasurementUnits';

export const REGIONAL_MATERIALS_UNIT_OPTIONS = RAW_MATERIALS_MEASUREMENT_UNIT_OPTIONS;

export const REGIONAL_MATERIALS_EXEMPLARY_PERFORMANCE_TEXT =
  'This credit is not eligible for exemplary performance under Innovation Credit.';
