import { describe, expect, it } from 'vitest';
import {
  formatRenewableEnergyUtilizationLabel,
  isRenewableEnergyUtilizationYes,
  renewableEnergyUtilizationFromApi,
  renewableEnergyUtilizationToApi,
} from './renewableEnergyUtilization';

describe('renewableEnergyUtilization', () => {
  it('maps API yes values to UI yes', () => {
    expect(renewableEnergyUtilizationFromApi('1')).toBe('yes');
    expect(renewableEnergyUtilizationFromApi('yes')).toBe('yes');
    expect(isRenewableEnergyUtilizationYes('true')).toBe(true);
  });

  it('maps API no values to UI no', () => {
    expect(renewableEnergyUtilizationFromApi('2')).toBe('no');
    expect(renewableEnergyUtilizationFromApi('no')).toBe('no');
    expect(isRenewableEnergyUtilizationYes('2')).toBe(false);
  });

  it('serializes UI values for POST', () => {
    expect(renewableEnergyUtilizationToApi('yes')).toBe('1');
    expect(renewableEnergyUtilizationToApi('no')).toBe('2');
    expect(renewableEnergyUtilizationToApi('1')).toBe('1');
  });

  it('formats display labels', () => {
    expect(formatRenewableEnergyUtilizationLabel('1')).toBe('Yes');
    expect(formatRenewableEnergyUtilizationLabel('2')).toBe('No');
  });
});
