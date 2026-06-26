/** Vendor decision on admin-uploaded registration/certification fee proposal. */

export const VENDOR_PROPOSAL_APPROVAL = {
  PENDING: 0,
  APPROVED: 1,
  REJECTED: 2,
} as const;

export type VendorProposalApprovalStatus = 'pending' | 'approved' | 'rejected';

export type PaymentWithProposalApproval = {
  paymentStatus?: number;
  paymentType?: string;
  proposalFile?: string;
  paymentMode?: string | number | null;
  payment_mode?: string | number | null;
  paymentReferenceNo?: string | null;
  payment_reference_no?: string | null;
  vendorProposalApprovalStatus?: number | string | null;
  vendor_proposal_approval_status?: number | string | null;
  proposalRejectionRemarks?: string | null;
  proposal_rejection_remarks?: string | null;
};

function normalizeApprovalRaw(
  raw: number | string | null | undefined
): VendorProposalApprovalStatus | null {
  if (raw === null || raw === undefined || raw === '') return null;
  if (raw === VENDOR_PROPOSAL_APPROVAL.APPROVED || raw === 'approved' || raw === '1') return 'approved';
  if (raw === VENDOR_PROPOSAL_APPROVAL.REJECTED || raw === 'rejected' || raw === '2') return 'rejected';
  if (raw === VENDOR_PROPOSAL_APPROVAL.PENDING || raw === 'pending' || raw === '0') return 'pending';
  return null;
}

/**
 * Resolves vendor proposal approval for UI gating.
 * Backward compatible: missing field + already-submitted payment (status 1/2) => approved.
 */
export function resolveVendorProposalApprovalStatus(
  payment: PaymentWithProposalApproval | null | undefined
): VendorProposalApprovalStatus {
  if (!payment) return 'approved';

  const explicit = normalizeApprovalRaw(
    payment.vendorProposalApprovalStatus ?? payment.vendor_proposal_approval_status
  );
  if (explicit) return explicit;

  const ps = Number(payment.paymentStatus ?? 0);
  if (ps === 1 || ps === 2) return 'approved';

  const hasProposal = Boolean(String(payment.proposalFile ?? '').trim());
  if (hasProposal && ps === 0) return 'pending';

  return 'approved';
}

export function vendorProposalApprovalLabel(status: VendorProposalApprovalStatus): string {
  switch (status) {
    case 'approved':
      return 'Proposal approved';
    case 'rejected':
      return 'Proposal rejected';
    default:
      return 'Awaiting your review';
  }
}

export function canVendorSubmitPaymentDetails(
  payment: PaymentWithProposalApproval | null | undefined
): boolean {
  return resolveVendorProposalApprovalStatus(payment) === 'approved';
}

/** True when vendor payment proof was submitted (status or persisted mode/reference on API). */
export function hasVendorSubmittedPaymentProof(
  payment: PaymentWithProposalApproval | null | undefined
): boolean {
  if (!payment) return false;
  const ps = Number(payment.paymentStatus ?? 0);
  if (ps === 1 || ps === 2) return true;
  if (ps === 3) return false;
  const mode = String(payment.paymentMode ?? payment.payment_mode ?? '').trim();
  const ref = String(payment.paymentReferenceNo ?? payment.payment_reference_no ?? '').trim();
  return Boolean(mode && ref);
}

/** Read-only payment proof (mode, reference, TDS) after vendor submitted and admin has not reset the proposal cycle. */
export function shouldShowVendorPaymentHistory(
  payment: PaymentWithProposalApproval | null | undefined
): boolean {
  if (!payment) return false;
  if (resolveVendorProposalApprovalStatus(payment) !== 'approved') return false;
  return hasVendorSubmittedPaymentProof(payment);
}

/** Payment submission form (mode, reference, TDS upload) — only after proposal approved and before/at admin rejection of proof. */
export function shouldShowVendorPaymentSubmissionForm(
  payment: PaymentWithProposalApproval | null | undefined
): boolean {
  if (!canVendorSubmitPaymentDetails(payment)) return false;
  if (hasVendorSubmittedPaymentProof(payment)) return false;
  const ps = Number(payment?.paymentStatus ?? 0);
  return ps === 0 || ps === 3;
}

/** Proposal approve/reject actions — only while vendor review is pending. */
export function canVendorReviewProposal(
  payment: PaymentWithProposalApproval | null | undefined
): boolean {
  return resolveVendorProposalApprovalStatus(payment) === 'pending';
}
