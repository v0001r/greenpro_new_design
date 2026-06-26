/** Admin review: 0=pending, 1=approved, 2=rejected */
export const URN_TAB_REVIEW_STATUS = {
  PENDING: 0,
  APPROVED: 1,
  REJECTED: 2,
} as const;

/** Admin sent uncertified URN back to vendor for corrections. */
export const VENDOR_RESUBMIT_URN_STATUS = 5;

/** Admin sent renewal URN back to vendor for corrections. */
export const RENEW_VENDOR_RESUBMIT_URN_STATUS = 16;

export const VENDOR_TAB_REVIEW_SAVE_BLOCKED_MESSAGE =
  'This section was approved by the admin and cannot be edited. Update only sections the admin rejected.';

export type VendorUrnTabReviewSlot = {
  tabKey: string;
  stepId: number | null;
  label: string;
  reviewStatus: number;
  rejectionRemarks: string | null;
  canSaveAndNext: boolean;
};

export type VendorRejectedDocumentSlot = {
  sectionKey?: string;
  slotKey?: string;
  subsectionKey?: string;
  tabKey?: string;
  stepId?: number | null;
  streamKey?: string;
};

export type VendorUrnTabReviewGuidance = {
  urnNo: string;
  urnStatus: number;
  restrictSaveAndNext: boolean;
  visibleRawMaterialSteps?: number[];
  processTabs: Record<string, VendorUrnTabReviewSlot>;
  rawMaterialSteps: Record<string, VendorUrnTabReviewSlot>;
  /** When set, only these document stream keys may be re-uploaded in rejected sections. */
  rejectedDocumentSlotKeys: string[];
  summary: {
    totalRequired: number;
    pending: number;
    approved: number;
    rejected: number;
    allReviewed: boolean;
    allApproved: boolean;
    hasRejection: boolean;
  } | null;
};

export function isVendorResubmitUrnStatus(urnStatus: number | null | undefined): boolean {
  const s = Number(urnStatus);
  return s === VENDOR_RESUBMIT_URN_STATUS || s === RENEW_VENDOR_RESUBMIT_URN_STATUS;
}

function buildDocumentStreamKey(slot: VendorRejectedDocumentSlot): string | null {
  const explicit = String(slot.streamKey ?? '').trim();
  if (explicit) return explicit;
  const sectionKey = String(slot.sectionKey ?? '').trim();
  const slotKey = String(slot.slotKey ?? '').trim();
  if (!sectionKey || !slotKey) return null;
  const subsectionKey = String(slot.subsectionKey ?? '').trim();
  return [sectionKey, subsectionKey, slotKey].filter(Boolean).join('|');
}

function parseRejectedDocumentSlotKeys(data: Record<string, unknown>): string[] {
  const raw =
    data.rejectedDocumentSlotKeys ??
    data.rejected_document_slot_keys ??
    data.rejectedDocuments ??
    data.rejected_documents;

  if (!Array.isArray(raw)) return [];

  const keys = new Set<string>();
  for (const item of raw) {
    if (typeof item === 'string' && item.trim()) {
      keys.add(item.trim());
      continue;
    }
    if (!item || typeof item !== 'object') continue;
    const built = buildDocumentStreamKey(item as VendorRejectedDocumentSlot);
    if (built) keys.add(built);
  }
  return Array.from(keys);
}

/** Lookup slot for a process tab or raw-material step (step id 1–15, keyed as string in API). */
export function getVendorTabReviewSlot(
  guidance: VendorUrnTabReviewGuidance | null | undefined,
  tabId: string,
  rawMaterialStepId?: number | null,
): VendorUrnTabReviewSlot | null {
  if (!guidance?.restrictSaveAndNext) return null;

  if (tabId === 'raw-materials') {
    if (rawMaterialStepId == null) return null;
    return guidance.rawMaterialSteps[String(rawMaterialStepId)] ?? null;
  }

  return guidance.processTabs[tabId] ?? null;
}

/**
 * When admin resends, only rejected tabs/steps may show Save & Next.
 * Otherwise all process sections keep normal save buttons.
 */
export function canVendorShowSaveAndNext(
  guidance: VendorUrnTabReviewGuidance | null | undefined,
  tabId: string,
  rawMaterialStepId?: number | null,
): boolean {
  if (!guidance?.restrictSaveAndNext) return true;
  return getVendorTabReviewSlot(guidance, tabId, rawMaterialStepId)?.canSaveAndNext === true;
}

/** Approved sections during resubmit: navigate forward without re-upload. */
export function canVendorShowResubmitNextOnly(
  guidance: VendorUrnTabReviewGuidance | null | undefined,
  tabId: string,
  rawMaterialStepId?: number | null,
): boolean {
  if (!guidance?.restrictSaveAndNext) return false;
  const slot = getVendorTabReviewSlot(guidance, tabId, rawMaterialStepId);
  return slot?.reviewStatus === URN_TAB_REVIEW_STATUS.APPROVED;
}

/** Block uploads on approved sections; on rejected sections allow only admin-flagged document slots when provided. */
export function getVendorResubmitUploadPolicy(
  guidance: VendorUrnTabReviewGuidance | null | undefined,
  tabId: string,
  rawMaterialStepId?: number | null,
): { uploadsDisabled: boolean; allowedDocumentSlotKeys: Set<string> | null } {
  if (!guidance?.restrictSaveAndNext) {
    return { uploadsDisabled: false, allowedDocumentSlotKeys: null };
  }

  if (!canVendorShowSaveAndNext(guidance, tabId, rawMaterialStepId)) {
    return { uploadsDisabled: true, allowedDocumentSlotKeys: null };
  }

  const keys = guidance.rejectedDocumentSlotKeys;
  if (keys.length > 0) {
    return { uploadsDisabled: false, allowedDocumentSlotKeys: new Set(keys) };
  }

  return { uploadsDisabled: false, allowedDocumentSlotKeys: null };
}

export function canVendorUploadDocumentSlot(
  guidance: VendorUrnTabReviewGuidance | null | undefined,
  tabId: string,
  rawMaterialStepId: number | null | undefined,
  streamSlotKey: string | null | undefined,
): boolean {
  const policy = getVendorResubmitUploadPolicy(guidance, tabId, rawMaterialStepId);
  if (policy.uploadsDisabled) return false;
  if (!policy.allowedDocumentSlotKeys || policy.allowedDocumentSlotKeys.size === 0) return true;
  if (!streamSlotKey) return false;
  return policy.allowedDocumentSlotKeys.has(streamSlotKey);
}

export function getVendorTabReviewRejectionRemarks(
  guidance: VendorUrnTabReviewGuidance | null | undefined,
  tabId: string,
  rawMaterialStepId?: number | null,
): string | null {
  const remarks = getVendorTabReviewSlot(guidance, tabId, rawMaterialStepId)?.rejectionRemarks;
  const trimmed = remarks?.trim();
  return trimmed || null;
}

export function parseVendorUrnTabReviewGuidance(
  payload: unknown,
): VendorUrnTabReviewGuidance | null {
  if (!payload || typeof payload !== 'object') return null;
  const root = payload as Record<string, unknown>;
  const data =
    root.data && typeof root.data === 'object'
      ? (root.data as Record<string, unknown>)
      : root;
  if (!data || typeof data !== 'object') return null;

  const urnNo = String(data.urnNo ?? data.urn_no ?? '').trim();
  if (!urnNo) return null;

  return {
    urnNo,
    urnStatus: Number(data.urnStatus ?? data.urn_status ?? 0),
    restrictSaveAndNext: Boolean(data.restrictSaveAndNext ?? data.restrict_save_and_next),
    visibleRawMaterialSteps: Array.isArray(data.visibleRawMaterialSteps)
      ? data.visibleRawMaterialSteps.map((n) => Number(n))
      : Array.isArray(data.visible_raw_material_steps)
        ? data.visible_raw_material_steps.map((n) => Number(n))
        : undefined,
    processTabs: (data.processTabs as Record<string, VendorUrnTabReviewSlot>) ??
      (data.process_tabs as Record<string, VendorUrnTabReviewSlot>) ??
      {},
    rawMaterialSteps:
      (data.rawMaterialSteps as Record<string, VendorUrnTabReviewSlot>) ??
      (data.raw_material_steps as Record<string, VendorUrnTabReviewSlot>) ??
      {},
    rejectedDocumentSlotKeys: parseRejectedDocumentSlotKeys(data),
    summary: (data.summary as VendorUrnTabReviewGuidance['summary']) ?? null,
  };
}
