import { describe, expect, it } from 'vitest';
import { validateManufacturingUnitName } from './manufacturingUnitNameValidation';

describe('validateManufacturingUnitName', () => {
  it('requires a non-empty name', () => {
    expect(validateManufacturingUnitName('')).toBe('Unit name is mandatory');
    expect(validateManufacturingUnitName('   ')).toBe('Unit name is mandatory');
  });

  it('enforces minimum length', () => {
    expect(validateManufacturingUnitName('ab')).toBe('Unit name must be at least 3 characters');
  });

  it('enforces maximum length on raw input (before trim)', () => {
    expect(validateManufacturingUnitName('a'.repeat(76))).toBe(
      'Unit name must not exceed 75 characters'
    );
    expect(validateManufacturingUnitName('a'.repeat(75))).toBeNull();
  });

  it('accepts valid names', () => {
    expect(validateManufacturingUnitName('Plant A')).toBeNull();
  });
});
