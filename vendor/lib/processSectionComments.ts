/** Admin process tab comments — shared parse/format with admin UrnProcessDetail. */

export const SECTION_TECH_DELIMITER = '\n\n---TECHNICAL_ADVISE---\n\n';
export const SECTION_FINAL_REVIEW_META_DELIMITER = '\n\n---FINAL_REVIEW_META---\n\n';

export type ParsedSectionComment = {
  commentHtml: string;
  technicalHtml: string;
  credits: string;
  maxCredits: string;
};

export function parseSectionComment(raw: unknown): ParsedSectionComment {
  const text =
    typeof raw === 'string' ? raw : raw != null && typeof raw === 'number' ? String(raw) : '';
  if (!text.trim()) return { commentHtml: '', technicalHtml: '', credits: '', maxCredits: '' };
  if (text.includes(SECTION_FINAL_REVIEW_META_DELIMITER)) {
    const [commentHtmlRaw, metaRaw] = text.split(SECTION_FINAL_REVIEW_META_DELIMITER);
    let technicalHtml = '';
    let credits = '';
    let maxCredits = '';
    try {
      const parsed = JSON.parse(metaRaw ?? '') as Record<string, unknown>;
      technicalHtml = String(parsed.technicalHtml ?? '').trim();
      credits = String(parsed.credits ?? '').trim();
      maxCredits = String(parsed.maxCredits ?? '').trim();
    } catch {
      technicalHtml = '';
      credits = '';
      maxCredits = '';
    }
    return { commentHtml: commentHtmlRaw ?? '', technicalHtml, credits, maxCredits };
  }
  if (!text.includes(SECTION_TECH_DELIMITER)) {
    return { commentHtml: text, technicalHtml: '', credits: '', maxCredits: '' };
  }
  const [commentHtml, technicalHtml] = text.split(SECTION_TECH_DELIMITER);
  return { commentHtml: commentHtml ?? '', technicalHtml: technicalHtml ?? '', credits: '', maxCredits: '' };
}

/** Candidate API keys per vendor tab id (camelCase + snake_case + known typos). */
export const VENDOR_COMMENT_FIELD_KEYS_BY_TAB: Record<string, readonly string[]> = {
  'product-design': ['productDesign', 'product_design'],
  'product-performance': ['productPerformance', 'product_performance'],
  'manufacturing-process': ['manfacturingProcess', 'manufacturingProcess', 'manufacturing_process'],
  'waste-management': ['wasteManagement', 'waste_management'],
  'life-cycle-approach': [
    'lifeCycleApproach',
    'life_cycle_approach',
    'lifeCycle_Approach',
    'life_cycle_Approach',
  ],
  'product-stewardship': ['productStewardship', 'product_stewardship'],
  innovation: ['productInnovation', 'product_innovation'],
};

export function rawMaterialCommentField(stepId: number): string {
  return `rawMaterials3${stepId}`;
}

export function getSectionCommentRawForVendorTab(
  comments: Record<string, unknown> | null | undefined,
  tabId: string,
  rawMaterialsStepId?: number
): string {
  if (!comments || typeof comments !== 'object') return '';

  if (tabId === 'raw-materials') {
    const stepId = rawMaterialsStepId ?? 1;
    const key = rawMaterialCommentField(stepId);
    const raw = comments[key];
    return typeof raw === 'string' ? raw : raw != null ? String(raw) : '';
  }

  const keys = VENDOR_COMMENT_FIELD_KEYS_BY_TAB[tabId];
  if (!keys) return '';

  for (const key of keys) {
    const raw = comments[key];
    if (typeof raw === 'string' && raw.trim()) return raw;
    if (raw != null && typeof raw !== 'object' && String(raw).trim()) return String(raw);
  }

  return '';
}

export function extractProcessCommentsPayload(data: unknown): Record<string, unknown> | null {
  if (!data || typeof data !== 'object') return null;
  const root = data as Record<string, unknown>;
  if (root.data && typeof root.data === 'object' && !Array.isArray(root.data)) {
    return root.data as Record<string, unknown>;
  }
  return root;
}

export function hasRichHtmlContent(html: string): boolean {
  const stripped = String(html ?? '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return stripped.length > 0;
}

/** Certification fee approved (`urn_status` 10) — when admin final review remarks unlock for vendors. */
export const VENDOR_PROCESS_ADMIN_COMMENTS_MIN_URN_STATUS = 10;

const CERTIFIED_PRODUCT_STATUS = 2;
const EXPIRED_CERTIFIED_PRODUCT_STATUS = 4;

export function extractEmbeddedProcessCommentsFromUrnItem(
  urnData: Record<string, unknown> | null | undefined
): Record<string, unknown> | null {
  if (!urnData || typeof urnData !== 'object') return null;
  const raw = urnData.process_comments ?? urnData.processComments;
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    return raw as Record<string, unknown>;
  }
  return null;
}

export function urnItemHasCertifiedProduct(
  urnData: Record<string, unknown> | null | undefined
): boolean {
  if (!urnData) return false;
  const primary = urnData.product_details;
  if (primary && typeof primary === 'object') {
    const status = Number((primary as Record<string, unknown>).productStatus);
    if (status === CERTIFIED_PRODUCT_STATUS || status === EXPIRED_CERTIFIED_PRODUCT_STATUS) {
      return true;
    }
  }
  const list = urnData.product_details_list;
  if (!Array.isArray(list)) return false;
  return list.some((row) => {
    if (!row || typeof row !== 'object') return false;
    const status = Number((row as Record<string, unknown>).productStatus);
    return status === CERTIFIED_PRODUCT_STATUS || status === EXPIRED_CERTIFIED_PRODUCT_STATUS;
  });
}

/** Vendor may read admin technical/final advise and credits on process tabs. */
export function canVendorViewProcessAdminComments(args: {
  urnStatus?: number | null;
  productStatus?: number | null;
  certificationPaymentApproved?: boolean;
  hasCertifiedProductOnUrn?: boolean;
}): boolean {
  const urnStatus = Number(args.urnStatus ?? 0);
  const productStatus = Number(args.productStatus ?? 0);
  if (args.hasCertifiedProductOnUrn) return true;
  if (productStatus === CERTIFIED_PRODUCT_STATUS || productStatus === EXPIRED_CERTIFIED_PRODUCT_STATUS) {
    return true;
  }
  if (urnStatus >= 11) return true;
  if (urnStatus >= VENDOR_PROCESS_ADMIN_COMMENTS_MIN_URN_STATUS) return true;
  if (args.certificationPaymentApproved && urnStatus >= 6) return true;
  return false;
}
