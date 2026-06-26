import { describe, expect, it } from 'vitest';
import {
  areAllVendorProcessTabsSavedForReview,
  isPersistedLifeCycleApproachOnUrn,
  isPersistedManufacturingProcessOnUrn,
  isPersistedProductStewardshipOnUrn,
  isPersistedWasteManagementOnUrn,
  type VendorProcessTabSavedState,
} from './vendorProcessTabsReviewReady';

const allSaved = (): VendorProcessTabSavedState => ({
  'product-design': true,
  'product-performance': true,
  'raw-materials': true,
  'manufacturing-process': true,
  'waste-management': true,
  'life-cycle-approach': true,
  'product-stewardship': true,
  innovation: true,
});

describe('areAllVendorProcessTabsSavedForReview', () => {
  it('is false when any tab is incomplete', () => {
    expect(areAllVendorProcessTabsSavedForReview({ ...allSaved(), innovation: false })).toBe(false);
  });

  it('is true when every tab is saved', () => {
    expect(areAllVendorProcessTabsSavedForReview(allSaved())).toBe(true);
  });
});

describe('persisted process section helpers', () => {
  it('detects manufacturing and waste status', () => {
    expect(
      isPersistedManufacturingProcessOnUrn({ process_manufacturing: { processManufacturingStatus: 1 } })
    ).toBe(true);
    expect(isPersistedWasteManagementOnUrn({ process_waste_management: { processWasteManagementStatus: 1 } })).toBe(
      true
    );
  });

  it('detects manufacturing and waste from saved server payloads without status flag', () => {
    expect(
      isPersistedManufacturingProcessOnUrn({ process_mp_manufacturing_units: [{ unitName: 'Plant A' }] })
    ).toBe(true);
    expect(
      isPersistedWasteManagementOnUrn({
        process_waste_management: { wmImplementationDetails: 'Recycling programme' },
      })
    ).toBe(true);
  });

  it('detects life cycle and stewardship from server data', () => {
    expect(
      isPersistedLifeCycleApproachOnUrn({
        process_life_cycle_approach: { lifeCycleImplementationDetails: 'Cradle-to-gate assessment' },
      })
    ).toBe(true);
    expect(
      isPersistedLifeCycleApproachOnUrn({
        process_life_cycle_approach_documents: [{ id: 1 }],
      })
    ).toBe(true);
    expect(
      isPersistedProductStewardshipOnUrn({
        process_product_stewardship: {
          programmeDetails: [{ programmeDetails: 'Programme A', numberOfPrograms: '2' }],
        },
      })
    ).toBe(true);
  });
});
