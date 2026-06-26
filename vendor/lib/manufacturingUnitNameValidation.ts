export const MANUFACTURING_UNIT_NAME_MIN_LENGTH = 3;
export const MANUFACTURING_UNIT_NAME_MAX_LENGTH = 75;

export function validateManufacturingUnitName(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return 'Unit name is mandatory';
  }
  if (value.length > MANUFACTURING_UNIT_NAME_MAX_LENGTH) {
    return `Unit name must not exceed ${MANUFACTURING_UNIT_NAME_MAX_LENGTH} characters`;
  }
  if (trimmed.length < MANUFACTURING_UNIT_NAME_MIN_LENGTH) {
    return `Unit name must be at least ${MANUFACTURING_UNIT_NAME_MIN_LENGTH} characters`;
  }
  return null;
}
