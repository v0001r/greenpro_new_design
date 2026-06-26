/**
 * Vendor-facing labels for URN activity log (Quick View timeline).
 * Backend may use admin-oriented strings; map to vendor perspective where helpful.
 */

export function formatVendorActivityName(
  activity: string | null | undefined,
  opts?: { vendorRejectedProposal?: boolean; urnStatus?: number | null }
): string {
  const s = String(activity ?? "").trim();
  if (!s) return "—";

  if (/unknown activity/i.test(s) && opts?.urnStatus != null && Number.isFinite(Number(opts.urnStatus))) {
    const status = Number(opts.urnStatus);
    if (status === 14 || status === 16) return "Process Form In Progress";
    if (status === 13) return "Renewal Payment Submitted";
    if (status === 12) return "Renewal Payment Pending";
    if (status === 15) return "Process Form Submitted";
    if (status >= 17) return "Final Verification Pending";
  }

  if (opts?.vendorRejectedProposal) {
    const withRemarks = s.match(/^vendor rejected registration fee proposal(?::\s*(.*))?$/i);
    if (withRemarks) {
      const remarks = withRemarks[1]?.trim();
      return remarks
        ? `You rejected the proposal document: ${remarks}`
        : "You rejected the proposal document";
    }
  }

  return s
    .replace(/vendor rejected registration fee proposal/gi, "You rejected the proposal document")
    .replace(/vendor approved registration fee proposal/gi, "You approved the proposal document")
    .replace(/admin uploaded revised registration fee proposal/gi, "Admin uploaded a revised proposal document")
    .replace(/admin rejected payment/gi, "Admin rejected your payment proof")
    .replace(/registration payment approved by admin/gi, "Admin approved your registration payment");
}

export function formatVendorNextActivity(
  nextActivity: string | null | undefined,
  opts?: {
    vendorRejectedProposal?: boolean;
    currentActivity?: string | null;
    urnStatus?: number | null;
  }
): string {
  const current = String(opts?.currentActivity ?? "").trim();
  const inferredRejected =
    opts?.vendorRejectedProposal ||
    /vendor rejected (?:registration )?(?:fee )?proposal/i.test(current) ||
    /you rejected the proposal document/i.test(current);

  if (inferredRejected) {
    return "Awaiting revised proposal from admin";
  }

  const s = String(nextActivity ?? "").trim();
  if (!s) return "—";

  if (/unknown activity/i.test(s) && opts?.urnStatus != null && Number.isFinite(Number(opts.urnStatus))) {
    const status = Number(opts.urnStatus);
    if (status === 14 || status === 16) return "Process Form Submitted";
    if (status === 13) return "Awaiting admin payment verification";
    if (status === 12) return "Submit renewal payment proof";
  }

  if (/certificate published/i.test(s) && opts?.urnStatus != null) {
    const status = Number(opts.urnStatus);
    if (status >= 12 && status <= 16) return "Process Form Submitted";
  }

  if (/upload revised proposal/i.test(s)) return "Review revised proposal document";
  if (/approve registration fee/i.test(s)) return "Awaiting admin payment verification";
  if (/submit registration payment|registration payment/i.test(s)) return "Submit payment proof on Payment tab";

  return s;
}
