import { describe, expect, it } from 'vitest';
import {
  computeReductionInSpecificElectricalSecYear1FromInputs,
  computeReductionInSpecificHazardousWasteYear1FromInputs,
  computeReductionInSpecificThermalSecYear1FromInputs,
  computeReductionInSpecificWaterSecYear1FromInputs,
  computeSpecificElectricalSecDisplayFromInputs,
  computeSpecificHazardousWasteDisplayFromInputs,
  computeSpecificThermalSecDisplayFromInputs,
  computeSpecificWaterSecDisplayFromInputs,
  readReductionInSpecificElectricalSecYear1Display,
  readReductionInSpecificWaterSecYear1Display,
  readSpecificElectricalSecDisplay,
  readSpecificWaterSecDisplay,
} from './manufacturingEcdApiDisplay';

describe('manufacturingEcdApiDisplay', () => {
  const sampleInputs = {
    ecdProductionYear1: 23,
    ecdProductionYear2: 12,
    ecdProductionYear3: 15,
    ecdElectricYear1: 10,
    ecdElectricYear2: 4,
    ecdElectricYear3: 3,
    ecdElectricUnit: 'kWh',
  };

  const sampleThermalInputs = {
    ...sampleInputs,
    ecdThermalFuel1Year1: 10,
    ecdThermalFuel1Year2: 11,
    ecdThermalFuel1Year3: 12,
    ecdCalorificFuel1Year1: 10,
    ecdCalorificFuel1Year2: 11,
    ecdCalorificFuel1Year3: 12,
    ecdThermalFuel2Year1: 10,
    ecdThermalFuel2Year2: 10,
    ecdThermalFuel2Year3: 10,
    ecdCalorificFuel2Year1: 11,
    ecdCalorificFuel2Year2: 12,
    ecdCalorificFuel2Year3: 13,
    ecdThermalFuel3Year1: 9,
    ecdThermalFuel3Year2: 10,
    ecdThermalFuel3Year3: 11,
    ecdCalorificFuel3Year1: 10,
    ecdCalorificFuel3Year2: 10,
    ecdCalorificFuel3Year3: 10,
  };

  it('live row 3 updates from rows 1/2', () => {
    const [y1, y2, y3] = computeSpecificElectricalSecDisplayFromInputs(sampleInputs);
    expect(y1).toBe('0.43');
    expect(y2).toBe('0.33');
    expect(y3).toBe('0.20');
  });

  it('live row 4 uses 2dp row 3 values (53.49)', () => {
    expect(computeReductionInSpecificElectricalSecYear1FromInputs(sampleInputs)).toBe('53.49');
  });

  it('live row 3/4 use electricity in selected unit (MWh/M³)', () => {
    const mwhInputs = {
      ecdProductionYear1: 32,
      ecdProductionYear2: 3232,
      ecdProductionYear3: 32,
      ecdElectricYear1: 3,
      ecdElectricYear2: 3,
      ecdElectricYear3: 32,
      ecdElectricUnit: 'MWh',
    };
    const [y1, y2, y3] = computeSpecificElectricalSecDisplayFromInputs(mwhInputs);
    expect(y1).toBe('0.09');
    expect(y2).toBe('0.00');
    expect(y3).toBe('1.00');
    expect(computeReductionInSpecificElectricalSecYear1FromInputs(mwhInputs)).toBe('-1011.11');
  });

  it('live row 12 from thermal inputs', () => {
    const [y1, y2, y3] = computeSpecificThermalSecDisplayFromInputs(sampleThermalInputs);
    expect(y1).toBe('13.04');
    expect(y2).toBe('28.42');
    expect(y3).toBe('25.60');
  });

  it('live row 13 uses 2dp row 12 values', () => {
    expect(computeReductionInSpecificThermalSecYear1FromInputs(sampleThermalInputs)).toBe('-96.32');
  });

  it('live row 13 for lower Year 1 STC sample', () => {
    const inputs = {
      ecdProductionYear1: 23,
      ecdProductionYear2: 12,
      ecdProductionYear3: 15,
      ecdThermalFuel1Year1: 199,
      ecdThermalFuel1Year2: 230,
      ecdThermalFuel1Year3: 263,
      ecdCalorificFuel1Year1: 1,
      ecdCalorificFuel1Year2: 1,
      ecdCalorificFuel1Year3: 1,
    };
    const [y1, y2, y3] = computeSpecificThermalSecDisplayFromInputs(inputs);
    expect(y1).toBe('8.65');
    expect(y2).toBe('19.17');
    expect(y3).toBe('17.53');
    expect(computeReductionInSpecificThermalSecYear1FromInputs(inputs)).toBe('-102.66');
  });

  it('reads water row 3/4 from API-backed fields (-53.85 reduction)', () => {
    const apiFields = {
      calculateBulkSwcMultipled: '0.65,1.23,1.00',
      calculateBulkSwc: -53.85,
    };
    const [y1, y2, y3] = readSpecificWaterSecDisplay(apiFields);
    expect(y1).toBe('0.65');
    expect(y2).toBe('1.23');
    expect(y3).toBe('1.00');
    expect(readReductionInSpecificWaterSecYear1Display(apiFields)).toBe('-53.85');
  });

  it('reads water row 3/4 from nested energyConsumptionDetails', () => {
    const apiFields = {
      energyConsumptionDetails: {
        specificWaterConsumption: { year1: 0.65, year2: 1.23, year3: 1.0 },
        reductionInSpecificWaterConsumption: { year1: -53.85 },
      },
    };
    const [y1, y2, y3] = readSpecificWaterSecDisplay(apiFields);
    expect(y1).toBe('0.65');
    expect(y2).toBe('1.23');
    expect(y3).toBe('1.00');
    expect(readReductionInSpecificWaterSecYear1Display(apiFields)).toBe('-53.85');
  });

  const sampleWaterInputs = {
    wcdProductionYear1: 23,
    wcdProductionYear2: 13,
    wcdProductionYear3: 12,
    wcdWaterYear1: 15,
    wcdWaterYear2: 16,
    wcdWaterYear3: 12,
  };

  it('live water row 3 updates from rows 1/2 on change', () => {
    const [y1, y2, y3] = computeSpecificWaterSecDisplayFromInputs(sampleWaterInputs);
    expect(y1).toBe('0.65');
    expect(y2).toBe('1.23');
    expect(y3).toBe('1.00');
  });

  it('live water row 4 uses 2dp row 3 values (-53.85)', () => {
    expect(computeReductionInSpecificWaterSecYear1FromInputs(sampleWaterInputs)).toBe('-53.85');
  });

  const sampleHazardousWasteInputs = {
    hazardousWasteProductionYear1: 12,
    hazardousWasteProductionYear2: 13,
    hazardousWasteProductionYear3: 14,
    hazardousWasteQuantityYear1: 34,
    hazardousWasteQuantityYear2: 23,
    hazardousWasteQuantityYear3: 34,
  };

  it('live hazardous waste row 3 updates from rows 1/2 on change', () => {
    const [y1, y2, y3] = computeSpecificHazardousWasteDisplayFromInputs(sampleHazardousWasteInputs);
    expect(y1).toBe('2.83');
    expect(y2).toBe('1.77');
    expect(y3).toBe('2.43');
  });

  it('live hazardous waste row 4 uses 2dp row 3 values (14.13)', () => {
    expect(computeReductionInSpecificHazardousWasteYear1FromInputs(sampleHazardousWasteInputs)).toBe(
      '14.13'
    );
  });

  it('reads row 3 from calculateBulkSecMultipled after save', () => {
    const [y1, y2, y3] = readSpecificElectricalSecDisplay({
      calculateBulkSecMultipled: '0.43,0.33,0.20',
    });
    expect(y1).toBe('0.43');
    expect(y2).toBe('0.33');
    expect(y3).toBe('0.20');
  });

  it('reads row 4 from calculateBulkSec after save', () => {
    expect(readReductionInSpecificElectricalSecYear1Display({ calculateBulkSec: 53.49 })).toBe(
      '53.49'
    );
  });
});
