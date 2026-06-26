import { describe, expect, it } from 'vitest';
import {
  buildEnergyConsumptionDisplayRows,
  buildManufacturingWeightedTotals,
  buildWaterConsumptionUnitMetrics,
  calcOnsiteRenewableKcal,
  calcTotalEnergy,
} from './manufacturingEcdMetrics';

describe('buildEnergyConsumptionDisplayRows', () => {
  it('returns all 16 energy consumption rows', () => {
    const rows = buildEnergyConsumptionDisplayRows({
      ecdProductionUnit: 'Units',
      ecdElectricUnit: 'kWh',
      ecdProductionYear1: 10,
      ecdProductionYear2: 10,
      ecdProductionYear3: 10,
      ecdElectricYear1: 10,
      ecdElectricYear2: 10,
      ecdElectricYear3: 10,
      ecdThermalUnitFuel1: 'Kgs',
      ecdThermalFuel1Year1: 1,
      ecdCalorificFuel1Year1: 100,
    });
    expect(rows).toHaveLength(16);
    expect(rows.map((r) => r.sno)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]);
    expect(rows[0]?.parameter).toBe('Production');
    expect(rows[15]?.parameter).toBe('Reduction in Overall SEC');
  });

  it('computes total thermal from fuel and calorific values', () => {
    const rows = buildEnergyConsumptionDisplayRows({
      ecdProductionUnit: 'Units',
      ecdElectricUnit: 'kWh',
      ecdProductionYear1: 10,
      ecdThermalFuel1Year1: 2,
      ecdCalorificFuel1Year1: 50,
      ecdThermalFuel2Year1: 0,
      ecdCalorificFuel2Year1: 0,
      ecdThermalFuel3Year1: 0,
      ecdCalorificFuel3Year1: 0,
    });
    const totalThermal = rows.find((r) => r.sno === 11);
    expect(totalThermal?.y1).toBe('100.00');
  });

  it('computes live row 3/4 from rows 1/2 (53.49 reduction)', () => {
    const rows = buildEnergyConsumptionDisplayRows({
      ecdProductionUnit: 'M³',
      ecdElectricUnit: 'kWh',
      ecdProductionYear1: 23,
      ecdProductionYear2: 12,
      ecdProductionYear3: 15,
      ecdElectricYear1: 10,
      ecdElectricYear2: 4,
      ecdElectricYear3: 3,
    });
    const row3 = rows.find((r) => r.sno === 3);
    const row4 = rows.find((r) => r.sno === 4);
    expect(row3?.y1).toBe('0.43');
    expect(row3?.y2).toBe('0.33');
    expect(row3?.y3).toBe('0.20');
    expect(row4?.y1).toBe('53.49');
  });

  it('live calc when only partial years filled', () => {
    const rows = buildEnergyConsumptionDisplayRows({
      ecdProductionYear1: 23,
      ecdElectricYear1: 10,
      ecdProductionYear3: 15,
      ecdElectricYear3: 3,
    });
    const row4 = rows.find((r) => r.sno === 4);
    expect(row4?.y1).toBe('53.49');
  });
});

describe('manufacturing weighted calculations', () => {
  it('converts MWh electricity to kWh while computing total energy', () => {
    const total = calcTotalEnergy(
      {
        ecdElectricUnit: 'MWh',
        ecdElectricYear3: 1,
      },
      3
    );
    expect(total).toBe(2_750_000);
  });

  it('treats Others renewable input as kCal when unit is kCal', () => {
    const onsite = calcOnsiteRenewableKcal({
      reSolarPhotovoltaic: 1,
      reWind: 0,
      reOthers: 100,
      reOthersUnit: 'kCal',
      reBiomass: 0,
      reSolarThermal: 0,
    });
    expect(onsite).toBe(2850);
  });
});
