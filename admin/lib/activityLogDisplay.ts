import {
  deriveQuickViewNextActivityFromUrnStatus,
  deriveRenewQuickViewNextActivityFromUrnStatus,
  isStalePreReviewNextActivity,
} from "@/lib/quickViewActivityTimeline";

/**
 * Display labels for URN activity log rows in admin Quick View.
 * Backend may still emit legacy "registration fee proposal" / "registration payment" copy;
 * vendor rejection of the proposal file is shown as "proposal document" (not payment rejection).
 */

export function formatQuickViewActivityName(
  activity: string | null | undefined,
  opts?: { vendorRejectedProposal?: boolean }
): string {
  const s = String(activity ?? "").trim();
  if (!s) return "-";

  if (opts?.vendorRejectedProposal) {
    const withRemarks = s.match(/^vendor rejected registration fee proposal(?::\s*(.*))?$/i);
    if (withRemarks) {
      const remarks = withRemarks[1]?.trim();
      return remarks
        ? `Vendor rejected proposal document: ${remarks}`
        : "Vendor rejected proposal document";
    }
    if (/vendor rejected registration (?:fee )?proposal/i.test(s)) {
      return s.replace(/vendor rejected registration (?:fee )?proposal/gi, "Vendor rejected proposal document");
    }
  }

  return s
    .replace(/vendor rejected registration fee proposal/gi, "Vendor rejected proposal document")
    .replace(/vendor approved registration fee proposal/gi, "Vendor approved proposal document")
    .replace(/admin uploaded revised registration fee proposal/gi, "Admin uploaded revised proposal document");
}

export function formatQuickViewNextActivity(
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
    /vendor rejected proposal document/i.test(current);

  if (inferredRejected) {
    return "Upload revised proposal document";
  }

  const urnStatus = opts?.urnStatus;
  if (urnStatus != null && Number.isFinite(Number(urnStatus))) {
    const statusNum = Number(urnStatus);
    if (statusNum >= 12 && statusNum <= 17) {
      const renewNext = deriveRenewQuickViewNextActivityFromUrnStatus(statusNum);
      if (!String(nextActivity ?? "").trim() || isStalePreReviewNextActivity(nextActivity, urnStatus)) {
        return renewNext;
      }
    }
    if (isStalePreReviewNextActivity(nextActivity, urnStatus)) {
      return deriveQuickViewNextActivityFromUrnStatus(statusNum);
    }
  }

  const s = String(nextActivity ?? "").trim();
  if (!s) {
    if (urnStatus != null && Number.isFinite(Number(urnStatus))) {
      const statusNum = Number(urnStatus);
      if (statusNum >= 12 && statusNum <= 17) {
        return deriveRenewQuickViewNextActivityFromUrnStatus(statusNum);
      }
      if (statusNum >= 4) return deriveQuickViewNextActivityFromUrnStatus(statusNum);
    }
    return "—";
  }
  return s;
}
