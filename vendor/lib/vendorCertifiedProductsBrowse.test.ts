import { describe, expect, it } from 'vitest';
import {
  getVendorProcessTabIdAtOffset,
  getVendorProcessTabIndex,
} from './vendorCertifiedProductsBrowse';

describe('vendorCertifiedProductsBrowse', () => {
  it('resolves adjacent process tab ids', () => {
    expect(getVendorProcessTabIndex('product-design')).toBeGreaterThanOrEqual(0);
    expect(getVendorProcessTabIdAtOffset('product-design', 1)).toBe('product-performance');
    expect(getVendorProcessTabIdAtOffset('innovation', 1)).toBe('site-visits');
    expect(getVendorProcessTabIdAtOffset('quick-view', -1)).toBeNull();
  });
});
