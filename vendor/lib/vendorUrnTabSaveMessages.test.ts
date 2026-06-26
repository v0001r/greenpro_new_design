import { describe, expect, it } from 'vitest';
import {
  formatVendorProcessTabAlreadyUpToDateMessage,
  formatVendorProcessTabSavedMessage,
  getVendorProcessTabLabel,
} from './vendorUrnTabSaveMessages';

describe('vendorUrnTabSaveMessages', () => {
  it('resolves known process tab labels', () => {
    expect(getVendorProcessTabLabel('manufacturing-process')).toBe('Manufacturing Process');
    expect(getVendorProcessTabLabel('waste-management')).toBe('Waste Management');
  });

  it('formats save success messages with the tab label', () => {
    expect(formatVendorProcessTabSavedMessage('manufacturing-process')).toBe(
      'Manufacturing Process Saved Successfully',
    );
    expect(formatVendorProcessTabSavedMessage('life-cycle-approach')).toBe(
      'Life Cycle Approach Saved Successfully',
    );
  });

  it('supports optional detail suffixes', () => {
    expect(
      formatVendorProcessTabSavedMessage('product-performance', {
        detail: '(2 files uploaded)',
      }),
    ).toBe('Product Performance Saved Successfully (2 files uploaded)');
  });

  it('formats already-up-to-date messages', () => {
    expect(formatVendorProcessTabAlreadyUpToDateMessage('innovation')).toBe(
      'Innovation is already up to date',
    );
  });
});
