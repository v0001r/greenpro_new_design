import { api } from "@/lib/api";
import { RENEW_URN_STATUS } from "@/lib/renew/urnStatus";

/** Uncertified admin section review — `urn_status === 4` (Admin Review Pending). */
export const URN_STATUS_ADMIN_REVIEW_PENDING = 4;

export const ADMIN_PROCESS_TAB_KEYS = [
  "product-design",
  "product-performance",
  "manufacturing-process",
  "waste-management",
  "life-cycle-approach",
  "product-stewardship",
  "innovation",
] as const;

export type AdminProcessTabKey = (typeof ADMIN_PROCESS_TAB_KEYS)[number];

export type TabReviewStatusCode = 0 | 1 | 2;

export type UrnTabReviewRow = {
  tabKey: string;
  stepId: number | null;
  reviewStatus: TabReviewStatusCode;
  rejectionRemarks: string | null;
  reviewedBy: string | null;
  reviewedAt: string | null;
};

export type UrnTabReviewSummary = {
  totalRequired: number;
  pending: number;
  approved: number;
  rejected: number;
  allReviewed: boolean;
  allApproved: boolean;
  hasRejection: boolean;
};

export type UrnTabReviewResponse = {
  urnNo: string;
  urnStatus: number;
  categoryRawMaterialForms: string;
  visibleRawMaterialSteps: number[];
  canReview: boolean;
  requiredTabs: Array<{
    tabKey: string;
    stepId: number | null;
    label: string;
  }>;
  reviews: UrnTabReviewRow[];
  summary: UrnTabReviewSummary;
};

export type UrnTabReviewQuickActions = {
  disableBoth: boolean;
  enableResend: boolean;
  enableSubmitFinal: boolean;
};

const URN_TAB_REVIEW_GET_PATH =
  (typeof process !== "undefined" && process.env.NEXT_PUBLIC_URN_TAB_REVIEW_GET_PATH?.trim()) ||
  "/api/admin/products/urn-tab-review/{urn}";

const URN_TAB_REVIEW_PATCH_PATH =
  (typeof process !== "undefined" && process.env.NEXT_PUBLIC_URN_TAB_REVIEW_PATCH_PATH?.trim()) ||
  "/api/admin/products/urn-tab-review";

function urnTabReviewGetPath(urnNo: string): string {
  return URN_TAB_REVIEW_GET_PATH.replace(/\{urn(_no)?\}/gi, encodeURIComponent(urnNo.trim()));
}

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

function parseReviewStatus(raw: unknown): TabReviewStatusCode {
  const n = Number(raw);
  if (n === 1) return 1;
  if (n === 2) return 2;
  return 0;
}

function parseReviewRow(raw: unknown): UrnTabReviewRow | null {
  const row = record(raw);
  const tabKey = String(row.tabKey ?? row.tab_key ?? "").trim();
  if (!tabKey) return null;
  const stepRaw = row.stepId ?? row.step_id;
  const stepId =
    stepRaw === null || stepRaw === undefined || stepRaw === ""
      ? null
      : Number(stepRaw);
  return {
    tabKey,
    stepId: Number.isFinite(stepId) ? stepId : null,
    reviewStatus: parseReviewStatus(row.reviewStatus ?? row.review_status),
    rejectionRemarks:
      row.rejectionRemarks != null
        ? String(row.rejectionRemarks)
        : row.rejection_remarks != null
          ? String(row.rejection_remarks)
          : null,
    reviewedBy:
      row.reviewedBy != null
        ? String(row.reviewedBy)
        : row.reviewed_by != null
          ? String(row.reviewed_by)
          : null,
    reviewedAt:
      row.reviewedAt != null
        ? String(row.reviewedAt)
        : row.reviewed_at != null
          ? String(row.reviewed_at)
          : null,
  };
}

function parseSummary(raw: unknown): UrnTabReviewSummary {
  const s = record(raw);
  return {
    totalRequired: Number(s.totalRequired ?? s.total_required ?? 0) || 0,
    pending: Number(s.pending ?? 0) || 0,
    approved: Number(s.approved ?? 0) || 0,
    rejected: Number(s.rejected ?? 0) || 0,
    allReviewed: Boolean(s.allReviewed ?? s.all_reviewed),
    allApproved: Boolean(s.allApproved ?? s.all_approved),
    hasRejection: Boolean(s.hasRejection ?? s.has_rejection),
  };
}

export function parseUrnTabReviewResponse(data: unknown): UrnTabReviewResponse | null {
  const root = record(data);
  const payload = root.data != null && typeof root.data === "object" ? record(root.data) : root;
  const urnNo = String(payload.urnNo ?? payload.urn_no ?? "").trim();
  if (!urnNo) return null;

  const reviewsRaw = Array.isArray(payload.reviews) ? payload.reviews : [];
  const reviews = reviewsRaw
    .map((row) => parseReviewRow(row))
    .filter((row): row is UrnTabReviewRow => row !== null);

  const requiredRaw = Array.isArray(payload.requiredTabs)
    ? payload.requiredTabs
    : Array.isArray(payload.required_tabs)
      ? payload.required_tabs
      : [];
  const requiredTabs = requiredRaw.map((item) => {
    const row = record(item);
    const stepRaw = row.stepId ?? row.step_id;
    const stepId =
      stepRaw === null || stepRaw === undefined || stepRaw === ""
        ? null
        : Number(stepRaw);
    return {
      tabKey: String(row.tabKey ?? row.tab_key ?? "").trim(),
      stepId: Number.isFinite(stepId) ? stepId : null,
      label: String(row.label ?? "").trim(),
    };
  });

  const visibleRaw = Array.isArray(payload.visibleRawMaterialSteps)
    ? payload.visibleRawMaterialSteps
    : Array.isArray(payload.visible_raw_material_steps)
      ? payload.visible_raw_material_steps
      : [];
  const visibleRawMaterialSteps = visibleRaw
    .map((v) => Number(v))
    .filter((n) => Number.isInteger(n) && n >= 1 && n <= 15);

  return {
    urnNo,
    urnStatus: Number(payload.urnStatus ?? payload.urn_status ?? 0) || 0,
    categoryRawMaterialForms: String(
      payload.categoryRawMaterialForms ?? payload.category_raw_material_forms ?? ""
    ),
    visibleRawMaterialSteps,
    canReview: Boolean(payload.canReview ?? payload.can_review),
    requiredTabs,
    reviews,
    summary: parseSummary(payload.summary),
  };
}

export function reviewLookupKey(tabKey: string, stepId: number | null | undefined): string {
  return `${tabKey}:${stepId ?? "null"}`;
}

export function buildReviewStatusMap(
  reviews: UrnTabReviewRow[]
): Map<string, UrnTabReviewRow> {
  const map = new Map<string, UrnTabReviewRow>();
  for (const row of reviews) {
    map.set(reviewLookupKey(row.tabKey, row.stepId), row);
  }
  return map;
}

export function getTabReviewStatus(
  map: Map<string, UrnTabReviewRow>,
  tabKey: string,
  stepId: number | null = null
): TabReviewStatusCode {
  return map.get(reviewLookupKey(tabKey, stepId))?.reviewStatus ?? 0;
}

export function getTabRejectionRemarks(
  map: Map<string, UrnTabReviewRow>,
  tabKey: string,
  stepId: number | null = null
): string | null {
  const remarks = map.get(reviewLookupKey(tabKey, stepId))?.rejectionRemarks;
  return remarks?.trim() ? remarks.trim() : null;
}

/** Worst-first: rejected > pending > approved for raw-materials tab strip. */
export function aggregateRawMaterialsTabStatus(
  map: Map<string, UrnTabReviewRow>,
  visibleSteps: number[]
): TabReviewStatusCode | null {
  if (visibleSteps.length === 0) return null;
  let hasPending = false;
  for (const stepId of visibleSteps) {
    const status = getTabReviewStatus(map, "raw-materials", stepId);
    if (status === 2) return 2;
    if (status === 0) hasPending = true;
  }
  if (hasPending) return 0;
  return 1;
}

export function deriveQuickViewActions(summary: UrnTabReviewSummary | null | undefined): UrnTabReviewQuickActions {
  if (!summary) {
    return { disableBoth: true, enableResend: false, enableSubmitFinal: false };
  }
  const disableBoth = !summary.allReviewed;
  const enableResend = summary.allReviewed && summary.hasRejection && !summary.allApproved;
  const enableSubmitFinal = summary.allReviewed && summary.allApproved;
  return { disableBoth, enableResend, enableSubmitFinal };
}

/** Uncertified flow: Approve/Reject only while URN is at Admin Review Pending (status 4). */
export function canShowUncertifiedAdminTabReviewActions(
  urnStatus: number | null | undefined,
  apiCanReview: boolean | undefined,
  readOnly: boolean
): boolean {
  if (readOnly) return false;
  if (Number(urnStatus) !== URN_STATUS_ADMIN_REVIEW_PENDING) return false;
  return Boolean(apiCanReview);
}

/** Renewal flow: Approve/Reject only while URN is at Check Process Forms (status 15). */
export function canShowRenewAdminTabReviewActions(
  urnStatus: number | null | undefined,
  apiCanReview: boolean | undefined,
  readOnly: boolean
): boolean {
  if (readOnly) return false;
  if (Number(urnStatus) !== RENEW_URN_STATUS.CHECK_PROCESS_FORMS) return false;
  return Boolean(apiCanReview);
}

export function reviewStatusLabel(status: TabReviewStatusCode): string {
  if (status === 1) return "Approved";
  if (status === 2) return "Rejected";
  return "Pending";
}

export type TabReviewSubmittingState = {
  lookupKey: string;
  decision: "approved" | "rejected";
} | null;

/** Per-button loading for section review Approve / Reject (only clicked button shows spinner). */
export function resolveTabReviewButtonLoading(
  submitting: TabReviewSubmittingState,
  tabKey: string,
  stepId: number | null | undefined
): { submittingApprove: boolean; submittingReject: boolean; busy: boolean } {
  const lookupKey = reviewLookupKey(tabKey, stepId ?? null);
  const isSubmittingHere = submitting?.lookupKey === lookupKey;
  const submittingApprove = Boolean(isSubmittingHere && submitting?.decision === "approved");
  const submittingReject = Boolean(isSubmittingHere && submitting?.decision === "rejected");
  return {
    submittingApprove,
    submittingReject,
    busy: submittingApprove || submittingReject,
  };
}

export type UrnTabReviewRequestOptions = {
  renewalCycleId?: string | null;
};

function renewTabReviewParams(options?: UrnTabReviewRequestOptions): Record<string, string> | undefined {
  const cycleId = options?.renewalCycleId?.trim();
  return cycleId ? { renewalCycleId: cycleId } : undefined;
}

export async function fetchUrnTabReviews(
  urnNo: string,
  options?: UrnTabReviewRequestOptions
): Promise<UrnTabReviewResponse | null> {
  const { data } = await api.get<unknown>(urnTabReviewGetPath(urnNo), {
    params: renewTabReviewParams(options),
  });
  return parseUrnTabReviewResponse(data);
}

export type SubmitUrnTabReviewBody = {
  urnNo: string;
  tabKey: string;
  stepId?: number;
  decision: "approved" | "rejected";
  rejectionRemarks?: string | null;
  renewalCycleId?: string | null;
};

export async function submitUrnTabReview(
  body: SubmitUrnTabReviewBody
): Promise<UrnTabReviewResponse | null> {
  const payload: Record<string, unknown> = {
    urnNo: body.urnNo,
    tabKey: body.tabKey,
    decision: body.decision,
    rejectionRemarks: body.rejectionRemarks ?? null,
  };
  const cycleId = body.renewalCycleId?.trim();
  if (cycleId) payload.renewalCycleId = cycleId;
  if (body.tabKey === "raw-materials" && body.stepId != null) {
    payload.stepId = body.stepId;
  }
  await api.patch<unknown>(URN_TAB_REVIEW_PATCH_PATH, payload);
  return fetchUrnTabReviews(body.urnNo, { renewalCycleId: body.renewalCycleId });
}

/** Merge PATCH partial response (review + summary) into existing state. */
export function mergeTabReviewPatchResponse(
  current: UrnTabReviewResponse,
  patchData: unknown
): UrnTabReviewResponse {
  const root = record(patchData);
  const payload = root.data != null && typeof root.data === "object" ? record(root.data) : root;
  const next = { ...current };

  const summaryRaw = payload.summary;
  if (summaryRaw) {
    next.summary = parseSummary(summaryRaw);
  }

  const reviewRaw = payload.review ?? payload.updatedReview;
  const parsedReview = parseReviewRow(reviewRaw);
  if (parsedReview) {
    const reviews = [...current.reviews];
    const key = reviewLookupKey(parsedReview.tabKey, parsedReview.stepId);
    const idx = reviews.findIndex((r) => reviewLookupKey(r.tabKey, r.stepId) === key);
    if (idx >= 0) reviews[idx] = parsedReview;
    else reviews.push(parsedReview);
    next.reviews = reviews;
  }

  return next;
}

export const URN_PROCESS_TAB_LABELS: Record<string, string> = {
  "quick-view": "Quick View",
  payment: "Payment",
  "site-visits": "Site Visits",
  "product-design": "Product Design",
  "product-performance": "Product Performance",
  "raw-materials": "Raw Materials",
  "manufacturing-process": "Manufacturing Process",
  "waste-management": "Waste Management",
  "life-cycle-approach": "Life Cycle Approach",
  "product-stewardship": "Product Stewardship",
  innovation: "Innovation",
};

export const RAW_MATERIALS_STEP_TITLES: Record<number, string> = {
  1: "Elimination of Hazardous Substances",
  2: "Recycled Content",
  3: "Regional Materials",
  4: "Rapidly Renewable Materials",
  5: "Green Supply Chain Management",
  6: "Elimination of Formaldehyde",
  7: "Recovery",
  8: "Elimination of Ozone Depleting / Global Warming Substances",
  9: "Elimination of Prohibited Flame Retardants",
  10: "Elimination of Prohibited Flame Solvents",
  11: "Reduce Environmental Impacts",
  12: "Utilization of Alternative Raw Materials",
  13: "Optimization of Raw Mix",
  14: "Additives",
  15: "Utilization RMC Alternative Raw Materials",
};

export function resolveUrnTabReviewSectionLabel(
  tabKey: string,
  stepId?: number | null,
  requiredTabs?: UrnTabReviewResponse["requiredTabs"],
): string {
  const normalizedStepId = stepId ?? null;
  const fromApi = requiredTabs
    ?.find((tab) => tab.tabKey === tabKey && (tab.stepId ?? null) === normalizedStepId)
    ?.label?.trim();
  if (fromApi) return fromApi;
  if (tabKey === "raw-materials") {
    return URN_PROCESS_TAB_LABELS["raw-materials"];
  }
  return URN_PROCESS_TAB_LABELS[tabKey] ?? tabKey.replace(/-/g, " ");
}

export function formatUrnTabReviewToastMessage(
  tabKey: string,
  decision: "approved" | "rejected",
  options?: {
    stepId?: number | null;
    requiredTabs?: UrnTabReviewResponse["requiredTabs"];
  },
): string {
  const sectionName = resolveUrnTabReviewSectionLabel(
    tabKey,
    options?.stepId,
    options?.requiredTabs,
  );
  const verb = decision === "approved" ? "approved" : "rejected";
  return `${sectionName} ${verb}.`;
}
