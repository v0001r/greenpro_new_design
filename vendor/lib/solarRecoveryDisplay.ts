export const SOLAR_RECOVERY_TITLE = 'Recovery of Broken Solar Cells / Modules';

export const SOLAR_RECOVERY_INTRO_DESCRIPTION =
  'Provide the details of broken solar cells / modules recycled against total quantity of broken solar cells / modules generated';

/** Muted blue-grey for parameter labels in manufacturing unit tables (matches design). */
export const SOLAR_RECOVERY_PARAMETER_TEXT_CLASS = 'text-[#4a607e]';

export const SOLAR_RECOVERY_PARAMETER_CELL_CLASS = `px-4 py-3 ${SOLAR_RECOVERY_PARAMETER_TEXT_CLASS}`;

export const SOLAR_RECOVERY_PARAMETER_LABELS = {
  totalBrokenSolarGenerated:
    'Total Quantity of Broken Solar Photovoltaic Cells / Modules Generated',
  totalBrokenSolarRecycled:
    'Total Quantity of Broken Solar Photovoltaic Cells / Modules Recycled',
  percentageUtilization:
    'Percentage Utilization of Broken Solar Cells / Modules (S. No 2 / S. No 1)',
} as const;

export const SOLAR_RECOVERY_MEASUREMENT_UNIT_LABEL = 'M²';

/** Stored unit id for M² on the recovery API (only unit allowed for this step). */
export const SOLAR_RECOVERY_DEFAULT_UNIT = 1;

export function resolveSolarRecoveryMeasurementUnit(_value?: unknown): number {
  return SOLAR_RECOVERY_DEFAULT_UNIT;
}

/** @deprecated Recovery step only allows M² — use SOLAR_RECOVERY_MEASUREMENT_UNIT_LABEL. */
export const SOLAR_RECOVERY_UNIT_OPTIONS = [
  { value: SOLAR_RECOVERY_DEFAULT_UNIT, label: SOLAR_RECOVERY_MEASUREMENT_UNIT_LABEL },
] as const;

/** Always M² for solar recovery manufacturing units. */
export function formatSolarRecoveryMeasurementUnit(_value?: unknown): string {
  return SOLAR_RECOVERY_MEASUREMENT_UNIT_LABEL;
}
