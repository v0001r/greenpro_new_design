import { describe, expect, it } from 'vitest';
import {
  URN_TAB_REVIEW_STATUS,
  canVendorShowResubmitNextOnly,
  canVendorShowSaveAndNext,
  canVendorUploadDocumentSlot,
  getVendorResubmitUploadPolicy,
  getVendorTabReviewRejectionRemarks,
  getVendorTabReviewSlot,
  parseVendorUrnTabReviewGuidance,
  type VendorUrnTabReviewGuidance,
} from './urnTabReviewVendor';

const unrestricted: VendorUrnTabReviewGuidance = {
  urnNo: 'URN-1',
  urnStatus: 3,
  restrictSaveAndNext: false,
  processTabs: {},
  rawMaterialSteps: {},
  rejectedDocumentSlotKeys: [],
  summary: null,
};

const restricted: VendorUrnTabReviewGuidance = {
  urnNo: 'URN-1',
  urnStatus: 5,
  restrictSaveAndNext: true,
  rejectedDocumentSlotKeys: ['product_performance|test_report_files|test_report_files'],
  processTabs: {
    'product-design': {
      tabKey: 'product-design',
      stepId: null,
      label: 'Product Design',
      reviewStatus: URN_TAB_REVIEW_STATUS.APPROVED,
      rejectionRemarks: null,
      canSaveAndNext: false,
    },
    'product-performance': {
      tabKey: 'product-performance',
      stepId: null,
      label: 'Product Performance',
      reviewStatus: URN_TAB_REVIEW_STATUS.REJECTED,
      rejectionRemarks: 'Update test reports.',
      canSaveAndNext: true,
    },
  },
  rawMaterialSteps: {
    '7': {
      tabKey: 'raw-materials',
      stepId: 7,
      label: 'Recovery',
      reviewStatus: URN_TAB_REVIEW_STATUS.REJECTED,
      rejectionRemarks: 'Fix recovery table.',
      canSaveAndNext: true,
    },
    '8': {
      tabKey: 'raw-materials',
      stepId: 8,
      label: 'Next step',
      reviewStatus: URN_TAB_REVIEW_STATUS.APPROVED,
      rejectionRemarks: null,
      canSaveAndNext: false,
    },
  },
  summary: {
    totalRequired: 4,
    pending: 0,
    approved: 2,
    rejected: 2,
    allReviewed: true,
    allApproved: false,
    hasRejection: true,
  },
};

describe('canVendorShowSaveAndNext', () => {
  it('allows save on all tabs when not restricting', () => {
    expect(canVendorShowSaveAndNext(unrestricted, 'product-design')).toBe(true);
    expect(canVendorShowSaveAndNext(unrestricted, 'raw-materials', 7)).toBe(true);
  });

  it('allows save only on rejected process tabs when restricting', () => {
    expect(canVendorShowSaveAndNext(restricted, 'product-design')).toBe(false);
    expect(canVendorShowSaveAndNext(restricted, 'product-performance')).toBe(true);
  });

  it('uses rawMaterialSteps keys for raw materials', () => {
    expect(canVendorShowSaveAndNext(restricted, 'raw-materials', 7)).toBe(true);
    expect(canVendorShowSaveAndNext(restricted, 'raw-materials', 8)).toBe(false);
    expect(canVendorShowSaveAndNext(restricted, 'raw-materials', 3)).toBe(false);
  });
});

describe('getVendorTabReviewRejectionRemarks', () => {
  it('returns remarks for rejected slots only', () => {
    expect(getVendorTabReviewRejectionRemarks(restricted, 'product-performance')).toBe(
      'Update test reports.',
    );
    expect(getVendorTabReviewRejectionRemarks(restricted, 'product-design')).toBeNull();
    expect(getVendorTabReviewRejectionRemarks(restricted, 'raw-materials', 7)).toBe(
      'Fix recovery table.',
    );
  });
});

describe('parseVendorUrnTabReviewGuidance', () => {
  it('parses wrapped API response', () => {
    const parsed = parseVendorUrnTabReviewGuidance({
      success: true,
      data: {
        urnNo: 'URN-20240302120000',
        urnStatus: 5,
        restrictSaveAndNext: true,
        processTabs: {},
        rawMaterialSteps: {},
      },
    });
    expect(parsed?.urnNo).toBe('URN-20240302120000');
    expect(parsed?.restrictSaveAndNext).toBe(true);
  });
});

describe('getVendorTabReviewSlot', () => {
  it('returns null when not restricting', () => {
    expect(getVendorTabReviewSlot(unrestricted, 'product-design')).toBeNull();
  });
});

describe('resubmit upload policy', () => {
  it('blocks uploads on approved sections', () => {
    expect(getVendorResubmitUploadPolicy(restricted, 'product-design', null)).toEqual({
      uploadsDisabled: true,
      allowedDocumentSlotKeys: null,
    });
  });

  it('allows only rejected document slots when API provides them', () => {
    const policy = getVendorResubmitUploadPolicy(restricted, 'product-performance', null);
    expect(policy.uploadsDisabled).toBe(false);
    expect(policy.allowedDocumentSlotKeys?.has('product_performance|test_report_files|test_report_files')).toBe(
      true
    );
    expect(
      canVendorUploadDocumentSlot(
        restricted,
        'product-performance',
        null,
        'product_performance|test_report_files|test_report_files'
      )
    ).toBe(true);
    expect(canVendorUploadDocumentSlot(restricted, 'product-performance', null, 'other-slot')).toBe(false);
  });

  it('shows next-only navigation on approved sections', () => {
    expect(canVendorShowResubmitNextOnly(restricted, 'product-design')).toBe(true);
    expect(canVendorShowResubmitNextOnly(restricted, 'product-performance')).toBe(false);
  });
});
