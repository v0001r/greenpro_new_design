/** When admin process-tab comments (technical / final review) stay editable on uncertified URNs. */

/** Vendor submitted certification payment proof — admin verification pending. */
export const URN_CERTIFICATION_PAYMENT_VERIFICATION_STATUS = 8;

export function hasVendorSubmittedCertificationPaymentForReview(args: {
  urnStatus: number | null;
  certificationPaymentStatus: number | null;
  certificationPaymentHasProof: boolean;
}): boolean {
  if (
    args.urnStatus != null &&
    args.urnStatus >= URN_CERTIFICATION_PAYMENT_VERIFICATION_STATUS
  ) {
    return true;
  }
  if (args.certificationPaymentStatus === 1) return true;
  if (args.certificationPaymentStatus === 0 && args.certificationPaymentHasProof) {
    return true;
  }
  return false;
}

/** Admin may save technical / final review comments until vendor submits certification payment for review. */
export function canEditUncertifiedAdminProcessComments(args: {
  readOnly: boolean;
  urnStatus: number | null;
  certificationPaymentStatus: number | null;
  certificationPaymentHasProof: boolean;
}): boolean {
  if (args.readOnly) return false;
  return !hasVendorSubmittedCertificationPaymentForReview({
    urnStatus: args.urnStatus,
    certificationPaymentStatus: args.certificationPaymentStatus,
    certificationPaymentHasProof: args.certificationPaymentHasProof,
  });
}
