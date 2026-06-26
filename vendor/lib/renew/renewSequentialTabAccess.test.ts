import { describe, expect, it } from 'vitest';
import { RENEW_URN_STATUS } from '@/lib/renew/urnStatus';
import {
  areAllRenewProcessTabsSavedForReview,
  buildRenewSequentialTabFilledState,
  canAccessRenewSequentialTab,
  canVendorAccessRenewTab,
  firstAccessibleRenewTabId,
  hasRenewManufacturingSaved,
  hasRenewProductPerformanceSaved,
  shouldRedirectLockedRenewTab,
} from '@/lib/renew/renewSequentialTabAccess';

describe('renewSequentialTabAccess', () => {
  const emptyDetails = { items: [{}], rawRoot: {}, productDetailsList: [{}] };

  it('unlocks only product-performance when no sections are saved', () => {
    const filled = buildRenewSequentialTabFilledState(emptyDetails, null);
    expect(filled['product-performance']).toBe(false);
    expect(canAccessRenewSequentialTab('product-performance', filled)).toBe(true);
    expect(canAccessRenewSequentialTab('manufacturing', filled)).toBe(false);
    expect(canAccessRenewSequentialTab('waste-management', filled)).toBe(false);
  });

  it('unlocks manufacturing after product performance is saved (status=1)', () => {
    const details = {
      items: [
        {
          product_performance: { productPerformanceStatus: 1 },
        },
      ],
      rawRoot: {},
      productDetailsList: [],
    };
    const filled = buildRenewSequentialTabFilledState(details, null);
    expect(filled['product-performance']).toBe(true);
    expect(canAccessRenewSequentialTab('manufacturing', filled)).toBe(true);
    expect(canAccessRenewSequentialTab('waste-management', filled)).toBe(false);
  });

  it('does not treat certified quick-view plants as manufacturing saved', () => {
    const quickView = {
      plants: [{ plantName: 'Plant A' }],
      manufacturingUnits: [{ unitName: 'Unit A' }],
    };
    expect(hasRenewManufacturingSaved(emptyDetails, quickView)).toBe(false);
    const filled = buildRenewSequentialTabFilledState(emptyDetails, quickView);
    expect(filled.manufacturing).toBe(false);
    expect(canAccessRenewSequentialTab('manufacturing', filled)).toBe(false);
  });

  it('does not treat certified performance rows without status=1 as saved', () => {
    const details = {
      items: [
        {
          product_performance: {
            testReports: [{ productName: 'A', testReportFileName: 'report.pdf' }],
          },
        },
      ],
      rawRoot: {},
      productDetailsList: [],
    };
    expect(hasRenewProductPerformanceSaved(details, null)).toBe(false);
    const filled = buildRenewSequentialTabFilledState(details, null);
    expect(filled['product-performance']).toBe(false);
    expect(canAccessRenewSequentialTab('manufacturing', filled)).toBe(false);
  });

  it('blocks process tabs until renewal payment is approved', () => {
    const filled = buildRenewSequentialTabFilledState(emptyDetails, null);
    expect(canVendorAccessRenewTab(RENEW_URN_STATUS.PAYMENT_PENDING, 'product-performance', filled)).toBe(
      false
    );
    expect(canVendorAccessRenewTab(RENEW_URN_STATUS.PAYMENT_APPROVED, 'product-performance', filled)).toBe(
      true
    );
    expect(canVendorAccessRenewTab(RENEW_URN_STATUS.PAYMENT_APPROVED, 'quick-view', filled)).toBe(true);
    expect(canVendorAccessRenewTab(RENEW_URN_STATUS.PAYMENT_APPROVED, 'payment', filled)).toBe(true);
  });

  it('returns the first sequential tab when nothing is saved', () => {
    const filled = buildRenewSequentialTabFilledState(emptyDetails, null);
    expect(firstAccessibleRenewTabId(RENEW_URN_STATUS.PAYMENT_APPROVED, filled)).toBe('product-performance');
  });

  it('enables submit for review when all renew status flags are present', () => {
    const details = {
      items: [
        {
          product_performance: { productPerformanceStatus: 1 },
          process_manufacturing: { processManufacturingStatus: 1 },
          process_waste_management: { processWasteManagementStatus: 1 },
          process_innovation: { processInnovationStatus: 1 },
        },
      ],
      rawRoot: {},
      productDetailsList: [],
    };
    expect(areAllRenewProcessTabsSavedForReview(details, null)).toBe(true);
  });

  it('reads saved status from quick-view when details row is missing', () => {
    const quickView = {
      product_performance: { productPerformanceStatus: 1 },
      process_manufacturing: { processManufacturingStatus: 1 },
      process_waste_management: { processWasteManagementStatus: 1 },
      process_innovation: { processInnovationStatus: 1 },
    };
    expect(areAllRenewProcessTabsSavedForReview(null, quickView)).toBe(true);
  });

  it('does not redirect editable process tabs locked only by sequential order', () => {
    const filled = buildRenewSequentialTabFilledState(emptyDetails, null);
    expect(
      shouldRedirectLockedRenewTab(RENEW_URN_STATUS.PAYMENT_APPROVED, 'manufacturing', filled)
    ).toBe(false);
  });

  it('still redirects process tabs when payment is not approved', () => {
    const filled = buildRenewSequentialTabFilledState(emptyDetails, null);
    expect(
      shouldRedirectLockedRenewTab(RENEW_URN_STATUS.PAYMENT_PENDING, 'product-performance', filled)
    ).toBe(true);
  });
});
