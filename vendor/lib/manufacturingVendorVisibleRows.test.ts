import { describe, expect, it } from 'vitest';
import {
  isVendorManufacturingEcdRowVisible,
  VENDOR_MANUFACTURING_ECD_MAX_ROW,
  VENDOR_MANUFACTURING_OFFSITE_MAX_ROW,
  VENDOR_MANUFACTURING_ONSITE_RE_MAX_ROW,
  VENDOR_MANUFACTURING_WCD_MAX_ROW,
} from './manufacturingVendorVisibleRows';

describe('manufacturingVendorVisibleRows', () => {
  it('limits vendor ECD table to 13 rows', () => {
    expect(VENDOR_MANUFACTURING_ECD_MAX_ROW).toBe(13);
    expect(isVendorManufacturingEcdRowVisible(13)).toBe(true);
    expect(isVendorManufacturingEcdRowVisible(14)).toBe(false);
  });

  it('documents vendor water / renewable row limits', () => {
    expect(VENDOR_MANUFACTURING_WCD_MAX_ROW).toBe(4);
    expect(VENDOR_MANUFACTURING_ONSITE_RE_MAX_ROW).toBe(5);
    expect(VENDOR_MANUFACTURING_OFFSITE_MAX_ROW).toBe(1);
  });
});
