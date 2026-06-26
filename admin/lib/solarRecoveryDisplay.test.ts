import { describe, expect, it } from 'vitest';
import {
  formatSolarRecoveryMeasurementUnit,
  resolveSolarRecoveryMeasurementUnit,
  SOLAR_RECOVERY_MEASUREMENT_UNIT_LABEL,
} from './solarRecoveryDisplay';

describe('solarRecoveryDisplay units', () => {
  it('only allows M²', () => {
    expect(SOLAR_RECOVERY_MEASUREMENT_UNIT_LABEL).toBe('M²');
    expect(formatSolarRecoveryMeasurementUnit(1)).toBe('M²');
    expect(formatSolarRecoveryMeasurementUnit(2)).toBe('M²');
    expect(formatSolarRecoveryMeasurementUnit('M³')).toBe('M²');
    expect(resolveSolarRecoveryMeasurementUnit(2)).toBe(1);
  });
});
