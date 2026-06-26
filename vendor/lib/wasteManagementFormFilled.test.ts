import { describe, expect, it } from 'vitest';
import {
  FORM_AT_LEAST_ONE_FIELD_MESSAGE,
} from './formAtLeastOneFieldMessage';
import {
  hasAnyWasteManagementFormFieldFilled,
  WASTE_MANAGEMENT_AT_LEAST_ONE_FIELD_MESSAGE,
} from './wasteManagementFormFilled';

const emptyUnit = () => ({
  unitName: '',
  wmImplementationDetailsWmUnits: '',
  hazardousWasteYear1: '',
  hazardousWasteYear2: '',
  hazardousWasteYear3: '',
  hazardousWasteProductionYear1: undefined,
  hazardousWasteProductionYear2: undefined,
  hazardousWasteProductionYear3: undefined,
  hazardousWasteQuantityYear1: undefined,
  hazardousWasteQuantityYear2: undefined,
  hazardousWasteQuantityYear3: undefined,
  nonHazardousWasteProductionYear1: undefined,
  nonHazardousWasteProductionYear2: undefined,
  nonHazardousWasteProductionYear3: undefined,
  nonHazardousWasteWaterYear1: undefined,
  nonHazardousWasteWaterYear2: undefined,
  nonHazardousWasteWaterYear3: undefined,
});

describe('hasAnyWasteManagementFormFieldFilled', () => {
  it('returns false for an empty form', () => {
    expect(
      hasAnyWasteManagementFormFieldFilled({
        wmImplementationDetails: '',
        wasteManagementUnits: [emptyUnit()],
        wasteManagementFiles: [],
        urnData: null,
      })
    ).toBe(false);
  });

  it('returns true when a unit field is filled', () => {
    expect(
      hasAnyWasteManagementFormFieldFilled({
        wasteManagementUnits: [{ ...emptyUnit(), unitName: 'Plant A' }],
      })
    ).toBe(true);
  });

  it('returns true when a new supporting document is selected', () => {
    expect(
      hasAnyWasteManagementFormFieldFilled({
        wasteManagementUnits: [emptyUnit()],
        wasteManagementFiles: [new File(['x'], 'wm.pdf', { type: 'application/pdf' })],
      })
    ).toBe(true);
  });

  it('does not treat persisted status or empty server units as filled', () => {
    expect(
      hasAnyWasteManagementFormFieldFilled({
        wasteManagementUnits: [emptyUnit()],
        urnData: {
          process_waste_management: { processWasteManagementStatus: 1 },
          process_wm_manufacturing_units: [{ unitName: '' }],
        },
      })
    ).toBe(false);
  });

  it('uses the shared at-least-one-field message constant', () => {
    expect(WASTE_MANAGEMENT_AT_LEAST_ONE_FIELD_MESSAGE).toBe(FORM_AT_LEAST_ONE_FIELD_MESSAGE);
  });
});
