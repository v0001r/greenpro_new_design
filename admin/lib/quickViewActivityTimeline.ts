/**
 * Pick the activity-log row that should drive admin Quick View Current/Next Activity.
 * Supplemental events (e.g. site visits) must not regress the displayed workflow stage.
 */

export type QuickViewTimelineLogLike = {
  activity?: string;
  next_activity?: string;
  responsibility?: string;
  next_responsibility?: string;
};

/** Vendor Quick View → Submit for review sets `urn_status` to 4. */
export const VENDOR_SUBMITTED_FOR_REVIEW_MIN_URN_STATUS = 4;

export function isSupplementalUrnActivityLog(activity: string | null | undefined): boolean {
  const s = String(activity ?? "").trim();
  if (!s) return false;
  return /site\s*visit|site\s*location|site\s*audit|audit\s*location/i.test(s);
}

export function isStalePreReviewNextActivity(
  nextActivity: string | null | undefined,
  urnStatus: number | null | undefined
): boolean {
  if (urnStatus == null || !Number.isFinite(Number(urnStatus))) return false;
  if (Number(urnStatus) < VENDOR_SUBMITTED_FOR_REVIEW_MIN_URN_STATUS) return false;
  const s = String(nextActivity ?? "").trim();
  if (!s) return false;
  return /submit\s+for\s+review/i.test(s);
}

/** Next activity label when backend emits a pre-review `next_activity` but URN status is already past review submit. */
export function deriveQuickViewNextActivityFromUrnStatus(urnStatus: number): string {
  const status = Number(urnStatus);
  if (!Number.isFinite(status)) return "—";
  if (status === 4) return "Form verification / Admin review";
  if (status === 5) return "Vendor response to admin feedback";
  if (status === 6) return "Admin final verification";
  if (status === 7) return "Certification fee payment (Vendor)";
  if (status === 8) return "Certification payment verification (Admin)";
  if (status === 9) return "Payment rejected — vendor resubmission";
  if (status === 10) return "Assign certification fee";
  if (status >= 11 && status < 12) return "Certified";
  return "—";
}

/** Renewal workflow (urn_status 12–17). */
export function deriveRenewQuickViewNextActivityFromUrnStatus(urnStatus: number): string {
  const status = Number(urnStatus);
  if (!Number.isFinite(status)) return "—";
  if (status === 12) return "Vendor renewal fee payment";
  if (status === 13) return "Admin renewal payment verification";
  if (status === 14) return "Vendor renew forms submission";
  if (status === 15) return "Admin process review";
  if (status === 16) return "Vendor response to admin feedback";
  if (status === 17) return "Admin final verification";
  if (status >= 11 && status < 12) return "Renewal completed";
  return "—";
}

export function resolveQuickViewTimelineLog<T extends QuickViewTimelineLogLike>(
  logs: T[],
  urnStatus: number | null | undefined
): T | null {
  if (!logs.length) return null;

  for (let i = logs.length - 1; i >= 0; i--) {
    const log = logs[i]!;
    const activity = String(log.activity ?? "").trim();
    if (isSupplementalUrnActivityLog(activity)) continue;
    if (isStalePreReviewNextActivity(log.next_activity, urnStatus)) continue;
    return log;
  }

  return logs[logs.length - 1] ?? null;
}
