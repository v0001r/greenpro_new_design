import { RENEW_URN_STATUS } from '@/lib/renew/urnStatus';

/** Vendor-facing renew flow label (Quick View action panel). */
export function getRenewFlowStatusLabel(urnStatus: number | null | undefined): string {
  const s = Number(urnStatus);
  switch (s) {
    case RENEW_URN_STATUS.PAYMENT_PENDING:
      return 'Renewal Payment Pending';
    case RENEW_URN_STATUS.PAYMENT_SUBMITTED:
      return 'Renewal Payment Submitted';
    case RENEW_URN_STATUS.PAYMENT_APPROVED:
      return 'Process Form In Progress';
    case RENEW_URN_STATUS.CHECK_PROCESS_FORMS:
      return 'Check Process Forms';
    case RENEW_URN_STATUS.VENDOR_RESPONSE_PENDING:
      return 'Process Form In Progress';
    case RENEW_URN_STATUS.FINAL_VERIFICATION_PENDING:
      return 'Final Verification Pending';
    case RENEW_URN_STATUS.VERIFICATION_COMPLETED:
      return 'Renewal Completed';
    default:
      return 'Renewal Payment Pending';
  }
}

export function shouldShowRenewSubmitForReview(urnStatus: number | null | undefined): boolean {
  const s = Number(urnStatus);
  return (
    s === RENEW_URN_STATUS.PAYMENT_APPROVED || s === RENEW_URN_STATUS.VENDOR_RESPONSE_PENDING
  );
}
