export const RENEW_URN_STATUS = {
  PAYMENT_PENDING: 12,
  PAYMENT_SUBMITTED: 13,
  PAYMENT_APPROVED: 14,
  CHECK_PROCESS_FORMS: 15,
  VENDOR_RESPONSE_PENDING: 16,
  FINAL_VERIFICATION_PENDING: 17,
  VERIFICATION_COMPLETED: 11,
} as const;

export type RenewUrnStatusLabel =
  | 'Renewal Payment Pending'
  | 'Renewal Payment Submitted'
  | 'Renewal Payment Approved'
  | 'Check Process Forms'
  | 'Vendor Response Pending'
  | 'Final Verification Pending'
  | 'Verification Completed'
  | 'Unknown';

export function getRenewUrnStatusLabel(status: number | string | null | undefined): RenewUrnStatusLabel {
  const raw = String(status ?? '').trim().toLowerCase();
  if (raw === 'verification completed' || raw === 'verified' || raw === 'completed') {
    return 'Verification Completed';
  }
  const n = Number(status);
  switch (n) {
    case RENEW_URN_STATUS.PAYMENT_PENDING:
      return 'Renewal Payment Pending';
    case RENEW_URN_STATUS.PAYMENT_SUBMITTED:
      return 'Renewal Payment Submitted';
    case RENEW_URN_STATUS.PAYMENT_APPROVED:
      return 'Renewal Payment Approved';
    case RENEW_URN_STATUS.CHECK_PROCESS_FORMS:
      return 'Check Process Forms';
    case RENEW_URN_STATUS.VENDOR_RESPONSE_PENDING:
      return 'Vendor Response Pending';
    case RENEW_URN_STATUS.FINAL_VERIFICATION_PENDING:
      return 'Final Verification Pending';
    case RENEW_URN_STATUS.VERIFICATION_COMPLETED:
      return 'Verification Completed';
    default:
      if (Number.isFinite(n) && n >= RENEW_URN_STATUS.VERIFICATION_COMPLETED) {
        return 'Verification Completed';
      }
      return 'Unknown';
  }
}

export function canVendorEditRenewProcessTabs(urnStatus: number | null | undefined): boolean {
  const s = Number(urnStatus);
  return (
    s === RENEW_URN_STATUS.PAYMENT_APPROVED ||
    s === RENEW_URN_STATUS.VENDOR_RESPONSE_PENDING
  );
}

export function isRenewProcessReadOnly(urnStatus: number | null | undefined): boolean {
  const s = Number(urnStatus);
  return (
    s === RENEW_URN_STATUS.PAYMENT_PENDING ||
    s === RENEW_URN_STATUS.PAYMENT_SUBMITTED ||
    s === RENEW_URN_STATUS.CHECK_PROCESS_FORMS ||
    s === RENEW_URN_STATUS.FINAL_VERIFICATION_PENDING ||
    s === RENEW_URN_STATUS.VERIFICATION_COMPLETED
  );
}
