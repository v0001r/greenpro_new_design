/** Unit-of-measurement options for raw-materials manufacturing unit grids (recycled, regional, rapidly renewable). */
export const RAW_MATERIALS_MEASUREMENT_UNIT_OPTIONS = [
  { value: 1, label: 'M³' },
  { value: 2, label: 'Kgs' },
  { value: 3, label: 'Tons' },
  { value: 4, label: 'liter' },
  { value: 5, label: 'Unit' },
] as const;

const RAW_MATERIALS_MEASUREMENT_UNIT_BY_VALUE: Record<number, string> = {
  1: 'M³',
  2: 'Kgs',
  3: 'Tons',
  4: 'liter',
  5: 'Unit',
};

const LEGACY_MEASUREMENT_LABELS: Record<string, string> = {
  kg: 'Kgs',
  ton: 'Tons',
  l: 'liter',
  liter: 'liter',
  units: 'Units',
  unit: 'Unit',
};

/** Map stored unit ids / legacy labels to display labels for raw-materials manufacturing units. */
export function formatRawMaterialsMeasurementUnit(value: unknown): string {
  if (value == null || value === '') return '—';

  const numeric = Number(value);
  if (Number.isFinite(numeric) && RAW_MATERIALS_MEASUREMENT_UNIT_BY_VALUE[numeric]) {
    return RAW_MATERIALS_MEASUREMENT_UNIT_BY_VALUE[numeric];
  }

  const normalized = String(value).trim();
  if (!normalized) return '—';

  const lower = normalized.toLowerCase();
  if (lower === 'm³' || lower === 'm3') return 'M³';
  if (LEGACY_MEASUREMENT_LABELS[lower]) return LEGACY_MEASUREMENT_LABELS[lower];

  return normalized;
}

export function isRawMaterialsMeasurementUnitValue(value: unknown): value is number {
  const numeric = Number(value);
  return Number.isFinite(numeric) && numeric >= 1 && numeric <= 5;
}
