/** Vendor decision on admin-uploaded registration fee proposal (admin UI). */

export const VENDOR_PROPOSAL_APPROVAL = {
  PENDING: 0,
  APPROVED: 1,
  REJECTED: 2,
} as const;

export type VendorProposalApprovalStatus = "pending" | "approved" | "rejected";

export type PaymentWithProposalApproval = {
  paymentStatus?: number | string;
  paymentType?: string;
  proposalFile?: string;
  vendorProposalApprovalStatus?: number | string | null;
  vendor_proposal_approval_status?: number | string | null;
  proposalRejectionRemarks?: string | null;
  proposal_rejection_remarks?: string | null;
};

function normalizeApprovalRaw(
  raw: number | string | null | undefined
): VendorProposalApprovalStatus | null {
  if (raw === null || raw === undefined || raw === "") return null;
  if (raw === VENDOR_PROPOSAL_APPROVAL.APPROVED || raw === "approved" || raw === "1") return "approved";
  if (raw === VENDOR_PROPOSAL_APPROVAL.REJECTED || raw === "rejected" || raw === "2") return "rejected";
  if (raw === VENDOR_PROPOSAL_APPROVAL.PENDING || raw === "pending" || raw === "0") return "pending";
  return null;
}

export function resolveVendorProposalApprovalStatus(
  payment: PaymentWithProposalApproval | null | undefined
): VendorProposalApprovalStatus {
  if (!payment) return "approved";

  const explicit = normalizeApprovalRaw(
    payment.vendorProposalApprovalStatus ?? payment.vendor_proposal_approval_status
  );
  if (explicit) return explicit;

  const ps = Number(payment.paymentStatus ?? 0);
  if (ps === 1 || ps === 2) return "approved";

  const hasProposal = Boolean(String(payment.proposalFile ?? "").trim());
  if (hasProposal && ps === 0) return "pending";

  return "approved";
}

export function vendorProposalApprovalLabel(status: VendorProposalApprovalStatus): string {
  switch (status) {
    case "approved":
      return "Proposal document approved by vendor";
    case "rejected":
      return "Proposal document rejected by vendor";
    default:
      return "Awaiting vendor review of proposal document";
  }
}
