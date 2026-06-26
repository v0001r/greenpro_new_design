import { describe, expect, it } from 'vitest';
import { hasDisplayablePlantData, isPlantArray, normalizePlantRow } from './renewDetailsShape';

describe('renewDetailsShape', () => {
  it('detects plant rows from renew details API', () => {
    const rows = [
      {
        productPlantId: 931,
        plantName: 'MFN15',
        plantLocation: 'Hyderabad 4',
        eoiNo: 'GPPMI003026',
      },
    ];
    expect(isPlantArray(rows)).toBe(true);
  });

  it('hasDisplayablePlantData rejects empty plant rows', () => {
    expect(hasDisplayablePlantData({ eoiNo: 'GPPMI003026' })).toBe(false);
    expect(hasDisplayablePlantData({ plantName: 'MFN11' })).toBe(true);
  });

  it('normalizes plant location with city/state/country', () => {
    const row = normalizePlantRow({
      plantName: 'MFN15',
      plantLocation: 'Hyderabad 4',
      city: 'Hyderabad',
      stateName: 'Telangana',
      countryName: 'India',
      eoiNo: 'GPPMI003026',
    });
    expect(row.plantName).toBe('MFN15');
    expect(row.stateName).toBe('Telangana');
    expect(row.plantLocation).toContain('Hyderabad 4');
    expect(row.plantLocation).toContain('Telangana');
  });
});
