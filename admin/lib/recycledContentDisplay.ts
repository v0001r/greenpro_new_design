import {
  RAW_MATERIALS_MEASUREMENT_UNIT_OPTIONS,
  formatRawMaterialsMeasurementUnit,
} from './rawMaterialsMeasurementUnits';

export const RECYCLED_CONTENT_UNIT_OPTIONS = RAW_MATERIALS_MEASUREMENT_UNIT_OPTIONS;

export const RECYCLED_CONTENT_PARAMETER_LABELS = {
  totalRawMaterialUsed: 'Total Quantity of Raw Materials Used',
  totalRecycledAndIndustrialWasteUsed: 'Total Quantity of Recycled Content and Industrial Waste Used',
  percentageRecycledContent:
    'Percentage of Recycled Content (Total Quantity of Recycled Content and Industrial Waste Used / Total Quantity of Raw Materials Used)',
} as const;

export const RECYCLED_CONTENT_INTRO_DESCRIPTION =
  'Provide the raw materials consumption and recycled content details for the last one year.';

/** @deprecated Use formatRawMaterialsMeasurementUnit */
export const formatRecycledContentMeasurementUnit = formatRawMaterialsMeasurementUnit;
