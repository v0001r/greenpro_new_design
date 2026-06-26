function toRecord(value: unknown): Record<string, unknown> | null {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return null;
}

/** Pull payment object from PATCH vendor-proposal-approval (or similar) responses. */
export function extractPaymentFromApiResponse(data: unknown): Record<string, unknown> | null {
  const root = toRecord(data);
  if (!root) return null;

  const candidates = [
    root,
    toRecord(root.data),
    toRecord(root.payment),
    Array.isArray(root.data) ? toRecord(root.data[0]) : null,
  ].filter((c): c is Record<string, unknown> => c !== null);

  for (const row of candidates) {
    const hasType = typeof row.paymentType === 'string';
    const hasApproval =
      row.vendorProposalApprovalStatus != null || row.vendor_proposal_approval_status != null;
    const hasProposal = typeof row.proposalFile === 'string';
    if (hasType || hasApproval || hasProposal) return row;
  }
  return null;
}
