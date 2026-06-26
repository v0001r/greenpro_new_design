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
  | "Renewal Payment Pending"
  | "Renewal Payment Submitted"
  | "Renewal Payment Approved"
  | "Check Process Forms"
  | "Vendor Response Pending"
  | "Final Verification Pending"
  | "Verification Completed"
  | "Unknown";

function renewUrnStatusLabelFromCode(n: number): RenewUrnStatusLabel | null {
  switch (n) {
    case RENEW_URN_STATUS.PAYMENT_PENDING:
      return "Renewal Payment Pending";
    case RENEW_URN_STATUS.PAYMENT_SUBMITTED:
      return "Renewal Payment Submitted";
    case RENEW_URN_STATUS.PAYMENT_APPROVED:
      return "Renewal Payment Approved";
    case RENEW_URN_STATUS.CHECK_PROCESS_FORMS:
      return "Check Process Forms";
    case RENEW_URN_STATUS.VENDOR_RESPONSE_PENDING:
      return "Vendor Response Pending";
    case RENEW_URN_STATUS.FINAL_VERIFICATION_PENDING:
      return "Final Verification Pending";
    case RENEW_URN_STATUS.VERIFICATION_COMPLETED:
      return "Verification Completed";
    default:
      if (Number.isFinite(n) && n >= RENEW_URN_STATUS.VERIFICATION_COMPLETED) {
        return "Verification Completed";
      }
      return null;
  }
}

function renewUrnStatusLabelFromString(raw: string): RenewUrnStatusLabel | null {
  const s = raw.trim().toLowerCase();
  if (!s) return null;
  if (s === "verification completed" || s === "verified" || s === "completed" || s.includes("renewal completed")) {
    return "Verification Completed";
  }
  if (s.includes("final verification")) return "Final Verification Pending";
  if (s.includes("vendor response")) return "Vendor Response Pending";
  if (s.includes("check process")) return "Check Process Forms";
  if (s.includes("payment approved") || s.includes("process form in progress")) {
    return "Renewal Payment Approved";
  }
  if (s.includes("payment submitted")) return "Renewal Payment Submitted";
  if (s.includes("payment pending") || s.includes("renewal payment pending")) {
    return "Renewal Payment Pending";
  }
  return null;
}

export function getRenewUrnStatusLabel(status: number | string | null | undefined): RenewUrnStatusLabel {
  if (status == null || status === "") return "Unknown";

  if (typeof status === "number" || /^-?\d+$/.test(String(status).trim())) {
    const fromCode = renewUrnStatusLabelFromCode(Number(status));
    if (fromCode) return fromCode;
  }

  const fromString = renewUrnStatusLabelFromString(String(status));
  if (fromString) return fromString;

  const n = Number(status);
  const fromNumeric = renewUrnStatusLabelFromCode(n);
  if (fromNumeric) return fromNumeric;

  return "Unknown";
}

/** Admin process tabs unlock at Check Process Forms — urn_status 15+. */
export function canAdminAccessRenewProcessTabs(urnStatus: number | null | undefined): boolean {
  const s = Number(urnStatus);
  return (
    s === RENEW_URN_STATUS.CHECK_PROCESS_FORMS ||
    s === RENEW_URN_STATUS.VENDOR_RESPONSE_PENDING ||
    s === RENEW_URN_STATUS.FINAL_VERIFICATION_PENDING ||
    s === RENEW_URN_STATUS.VERIFICATION_COMPLETED
  );
}

/** Admin Quick View amber panel — always shown on renew process Quick View. */
export function isRenewAdminQuickActionPanelVisible(_urnStatus?: number | null): boolean {
  return true;
}

export function renewAdminQuickActionStageLabel(urnStatus: number): string {
  switch (Number(urnStatus)) {
    case RENEW_URN_STATUS.PAYMENT_PENDING:
      return "Renewal fee generated";
    case RENEW_URN_STATUS.PAYMENT_SUBMITTED:
      return "Payment verification";
    case RENEW_URN_STATUS.PAYMENT_APPROVED:
      return "Forms submission";
    case RENEW_URN_STATUS.CHECK_PROCESS_FORMS:
      return "Admin review";
    case RENEW_URN_STATUS.VENDOR_RESPONSE_PENDING:
      return "Vendor response pending";
    case RENEW_URN_STATUS.FINAL_VERIFICATION_PENDING:
      return "Final verification pending";
    case RENEW_URN_STATUS.VERIFICATION_COMPLETED:
      return "Renewal completed";
    default:
      return "Renewal workflow";
  }
}

export function renewAdminQuickActionPanelMessage(urnStatus: number): string {
  switch (Number(urnStatus)) {
    case RENEW_URN_STATUS.PAYMENT_PENDING:
      return "Renewal fee is generated. Open the Payment tab to review or update the renewal fee before the vendor pays.";
    case RENEW_URN_STATUS.PAYMENT_SUBMITTED:
      return "Vendor submitted payment proof. Approve payment on the Payment tab to unlock process sections.";
    case RENEW_URN_STATUS.PAYMENT_APPROVED:
      return "Payment is approved. Process tabs unlock once the vendor submits renewal forms (URN status 15).";
    case RENEW_URN_STATUS.CHECK_PROCESS_FORMS:
      return "Approve or reject each process section, then use the actions below.";
    case RENEW_URN_STATUS.VENDOR_RESPONSE_PENDING:
      return "Submission was resent to the vendor. They can update process forms while you monitor status below. Actions stay available for the next admin step.";
    case RENEW_URN_STATUS.FINAL_VERIFICATION_PENDING:
      return "Final verification is in progress. Review status below; use Submit for Final Review when all sections are approved.";
    case RENEW_URN_STATUS.VERIFICATION_COMPLETED:
      return "This renewal cycle is complete. Workflow actions are disabled; you can still review tabs and documents.";
    default:
      return "Monitor renewal status below. Workflow actions unlock as the renewal advances.";
  }
}

/** Resend / submit-for-final-review buttons apply during admin review stages (15–17). */
export function canUseRenewAdminQuickActionButtons(urnStatus: number | null | undefined): boolean {
  const s = Number(urnStatus);
  return (
    s === RENEW_URN_STATUS.CHECK_PROCESS_FORMS ||
    s === RENEW_URN_STATUS.VENDOR_RESPONSE_PENDING ||
    s === RENEW_URN_STATUS.FINAL_VERIFICATION_PENDING
  );
}
