import { describe, expect, it } from 'vitest';
import {
  filterPlantsForSubmit,
  isPlantRowEmpty,
  shouldValidatePlantRow,
} from './plantRowsValidation';

const emptyPlant = {
  plantName: '',
  plantLocation: '',
  countryId: '',
  stateId: '',
  city: '',
};

const filledPlant = {
  plantName: 'Plant A',
  plantLocation: 'Address 1',
  countryId: 'c1',
  stateId: 's1',
  city: 'City',
};

describe('plantRowsValidation', () => {
  it('treats only the first row as required when additional rows are empty', () => {
    expect(shouldValidatePlantRow(emptyPlant, 0)).toBe(true);
    expect(shouldValidatePlantRow(emptyPlant, 1)).toBe(false);
    expect(shouldValidatePlantRow(filledPlant, 1)).toBe(true);
  });

  it('filters blank optional manufacturing rows before submit', () => {
    expect(
      filterPlantsForSubmit([filledPlant, emptyPlant, { ...filledPlant, plantName: 'Plant B' }])
    ).toHaveLength(2);
    expect(isPlantRowEmpty(emptyPlant)).toBe(true);
  });
});
