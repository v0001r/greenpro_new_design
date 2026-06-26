/** Vendor "Submit for review" visibility after registration payment approval. */

/** Admin submitted URN for final review (`urn_status` 6+). */
export const VENDOR_FINAL_REVIEW_SUBMITTED_MIN_URN_STATUS = 6;

export function isRegistrationPaymentApproved(
  payment: { paymentStatus?: number | string } | null | undefined
): boolean {
  if (!payment) return false;
  const status = Number(payment.paymentStatus);
  return Number.isFinite(status) && status === 2;
}

export function isCertificationPaymentApproved(
  payment: { paymentStatus?: number | string } | null | undefined
): boolean {
  if (!payment) return false;
  const status = Number(payment.paymentStatus);
  return Number.isFinite(status) && status === 2;
}

/**
 * Show when vendor may submit process forms for admin review.
 * Forms unlock when registration payment is approved even if urn_status is still 1–2;
 * backend should advance to 3 on approve, but we must not hide the button when it does not.
 */
export function shouldShowVendorSubmitForReview(
  urnStatus: number,
  registrationPaymentApproved: boolean
): boolean {
  if (urnStatus === 3 || urnStatus === 5) return true;
  if (registrationPaymentApproved && (urnStatus === 1 || urnStatus === 2)) return true;
  return false;
}

/** After Quick View → Submit for review, URN status becomes 4 and process tabs are locked. */
export function isVendorUrnLockedAfterReviewSubmit(
  urnStatus: number,
  certificationPaymentApproved = false
): boolean {
  const status = Number(urnStatus);
  if (status === 4) return true;
  if (status >= VENDOR_FINAL_REVIEW_SUBMITTED_MIN_URN_STATUS && !certificationPaymentApproved) {
    return true;
  }
  return false;
}

/** Vendor may save Product Design / Performance / other process sections repeatedly until review submit. */
export function canVendorResaveProcessSections(
  urnStatus: number,
  certificationPaymentApproved = false
): boolean {
  return !isVendorUrnLockedAfterReviewSubmit(urnStatus, certificationPaymentApproved);
}

function isVendorUrnLockedForFinalReviewUntilCertFeeApproved(
  urnStatus: number,
  certificationPaymentApproved: boolean
): boolean {
  const status = Number(urnStatus);
  return status >= VENDOR_FINAL_REVIEW_SUBMITTED_MIN_URN_STATUS && !certificationPaymentApproved;
}

/**
 * Vendor URN detail tab access (Quick View, Payment, Site Visits, process tabs).
 * After admin submits for final review (`urn_status >= 6`), only Quick View and Payment stay
 * enabled until admin approves the certification fee.
 * After vendor Submit for review (`urn_status === 4`), Quick View, Payment, and Site Visits stay
 * enabled until admin resends.
 * When admin assigns certification payment, only Quick View and Payment stay enabled until approved.
 */
export function canVendorAccessUrnTab(
  urnStatus: number,
  tabId: string,
  registrationPaymentApproved = false,
  registrationPaymentAllocated = false,
  certificationPaymentAllocated = false,
  certificationPaymentApproved = false,
): boolean {
  const status = Number(urnStatus);

  if (isVendorUrnLockedForFinalReviewUntilCertFeeApproved(status, certificationPaymentApproved)) {
    return tabId === 'quick-view' || tabId === 'payment';
  }

  const certificationFeePending =
    certificationPaymentAllocated && !certificationPaymentApproved;
  if (certificationFeePending) {
    return tabId === 'quick-view' || tabId === 'payment';
  }

  if (status === 4) {
    return tabId === 'quick-view' || tabId === 'payment' || tabId === 'site-visits';
  }

  if (tabId === 'site-visits') return true;

  if (registrationPaymentApproved) return true;

  if (status === 0) return tabId === 'quick-view';

  if (status === 1 || status === 2) {
    if (tabId === 'quick-view') return true;
    if (tabId === 'payment') return registrationPaymentAllocated;
    return false;
  }

  return true;
}
