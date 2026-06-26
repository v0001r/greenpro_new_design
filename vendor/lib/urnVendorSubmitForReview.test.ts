import { describe, expect, it } from 'vitest';
import {
  canVendorAccessUrnTab,
  canVendorResaveProcessSections,
  isCertificationPaymentApproved,
  isRegistrationPaymentApproved,
  isVendorUrnLockedAfterReviewSubmit,
  shouldShowVendorSubmitForReview,
} from './urnVendorSubmitForReview';

describe('urnVendorSubmitForReview', () => {
  describe('isRegistrationPaymentApproved', () => {
    it('is true when paymentStatus is 2', () => {
      expect(isRegistrationPaymentApproved({ paymentStatus: 2 })).toBe(true);
    });

    it('is false for other statuses', () => {
      expect(isRegistrationPaymentApproved({ paymentStatus: 1 })).toBe(false);
      expect(isRegistrationPaymentApproved(null)).toBe(false);
    });
  });

  describe('isCertificationPaymentApproved', () => {
    it('is true when paymentStatus is 2', () => {
      expect(isCertificationPaymentApproved({ paymentStatus: 2 })).toBe(true);
    });

    it('is false for other statuses', () => {
      expect(isCertificationPaymentApproved({ paymentStatus: 1 })).toBe(false);
      expect(isCertificationPaymentApproved(null)).toBe(false);
    });
  });

  describe('shouldShowVendorSubmitForReview', () => {
    it('shows at process-form milestones', () => {
      expect(shouldShowVendorSubmitForReview(3, false)).toBe(true);
      expect(shouldShowVendorSubmitForReview(5, false)).toBe(true);
    });

    it('shows when payment approved but urn_status not yet advanced', () => {
      expect(shouldShowVendorSubmitForReview(1, true)).toBe(true);
      expect(shouldShowVendorSubmitForReview(2, true)).toBe(true);
    });

    it('hides before payment approval at registration stages', () => {
      expect(shouldShowVendorSubmitForReview(1, false)).toBe(false);
      expect(shouldShowVendorSubmitForReview(2, false)).toBe(false);
    });

    it('hides after vendor already submitted for review', () => {
      expect(shouldShowVendorSubmitForReview(4, true)).toBe(false);
    });
  });

  describe('process section resave', () => {
    it('locks after review submit (status 4)', () => {
      expect(isVendorUrnLockedAfterReviewSubmit(4)).toBe(true);
      expect(canVendorResaveProcessSections(4)).toBe(false);
    });

    it('locks after admin final review submit (status 6) until certification fee approved', () => {
      expect(isVendorUrnLockedAfterReviewSubmit(6)).toBe(true);
      expect(isVendorUrnLockedAfterReviewSubmit(6, true)).toBe(false);
      expect(canVendorResaveProcessSections(6)).toBe(false);
      expect(canVendorResaveProcessSections(6, true)).toBe(true);
    });

    it('allows resave while filling forms (status 3)', () => {
      expect(canVendorResaveProcessSections(3)).toBe(true);
    });
  });

  describe('canVendorAccessUrnTab', () => {
    it('after submit for review (status 4), quick view, payment, and site visits stay enabled', () => {
      expect(canVendorAccessUrnTab(4, 'quick-view', true, true)).toBe(true);
      expect(canVendorAccessUrnTab(4, 'payment', true, true)).toBe(true);
      expect(canVendorAccessUrnTab(4, 'site-visits', true, true)).toBe(true);
      expect(canVendorAccessUrnTab(4, 'product-design', true, true)).toBe(false);
      expect(canVendorAccessUrnTab(4, 'innovation', true, true)).toBe(false);
    });

    it('site visits is enabled before payment allocation and at registration status 0', () => {
      expect(canVendorAccessUrnTab(0, 'site-visits', false, false)).toBe(true);
      expect(canVendorAccessUrnTab(1, 'site-visits', false, false)).toBe(true);
      expect(canVendorAccessUrnTab(2, 'site-visits', false, true)).toBe(true);
    });

    it('after admin resend (status 5), process tabs unlock when registration payment approved', () => {
      expect(canVendorAccessUrnTab(5, 'product-design', true, true)).toBe(true);
      expect(canVendorAccessUrnTab(5, 'innovation', true, true)).toBe(true);
    });

    it('after admin submits for final review (status 6), only quick view and payment stay enabled', () => {
      expect(canVendorAccessUrnTab(6, 'quick-view', true, true, false, false)).toBe(true);
      expect(canVendorAccessUrnTab(6, 'payment', true, true, false, false)).toBe(true);
      expect(canVendorAccessUrnTab(6, 'site-visits', true, true, false, false)).toBe(false);
      expect(canVendorAccessUrnTab(6, 'product-design', true, true, false, false)).toBe(false);
      expect(canVendorAccessUrnTab(6, 'innovation', true, true, false, false)).toBe(false);
    });

    it('when certification payment is assigned but not approved, only quick view and payment are enabled', () => {
      expect(
        canVendorAccessUrnTab(7, 'quick-view', true, true, true, false)
      ).toBe(true);
      expect(
        canVendorAccessUrnTab(7, 'payment', true, true, true, false)
      ).toBe(true);
      expect(
        canVendorAccessUrnTab(7, 'site-visits', true, true, true, false)
      ).toBe(false);
      expect(
        canVendorAccessUrnTab(7, 'product-design', true, true, true, false)
      ).toBe(false);
      expect(
        canVendorAccessUrnTab(8, 'innovation', true, true, true, false)
      ).toBe(false);
    });

    it('after certification payment is admin-approved, all tabs unlock again', () => {
      expect(
        canVendorAccessUrnTab(10, 'product-design', true, true, true, true)
      ).toBe(true);
      expect(
        canVendorAccessUrnTab(10, 'site-visits', true, true, true, true)
      ).toBe(true);
      expect(
        canVendorAccessUrnTab(11, 'innovation', true, true, true, true)
      ).toBe(true);
    });
  });
});
