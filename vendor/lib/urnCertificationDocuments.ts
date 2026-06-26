import { resolveUrnDocumentUrl } from '@/lib/urnDocumentUrl';
import type { DocumentStreamContext, DocumentStreamQuery, PaymentDocumentSlotKey } from '@/lib/documentStream';
import { buildStreamQueryForCertificationDoc, streamQueryFromPaymentFile, isCertificationSubsectionSlotSection, isSubsectionTagSlotSection } from '@/lib/documentStream';

export type UrnDocumentRecordInput = {
  _id?: string;
  productDocumentId?: number;
  product_document_id?: number;
  documentLink?: string;
  document_link?: string;
  document_url?: string;
  documentOriginalName?: string;
  document_original_name?: string;
  documentName?: string;
  document_name?: string;
  documentForm?: string;
  document_form?: string;
  documentFormSubsection?: string;
  document_form_subsection?: string;
  documentTag?: string;
  document_tag?: string;
  urnNo?: string;
  eoiNo?: string;
  createdDate?: string;
  createdAt?: string;
  updatedDate?: string;
  updatedAt?: string;
  isDeleted?: boolean;
  is_deleted?: boolean;
};

export type UrnPaymentFileInput = {
  path: string;
  sectionLabel: string;
  subsectionLabel: string;
  slotKey?: PaymentDocumentSlotKey;
  paymentType?: string;
};

export type UrnCertificationDocument = {
  id: string;
  sectionLabel: string;
  subsectionLabel: string;
  eoiNo: string;
  previewUrl: string;
  originalName: string;
  storedName: string;
  sourcePath: string;
  productDocumentId?: number;
  documentForm?: string;
  uploadedAtMs?: number;
  __pendingUpload?: boolean;
  streamQuery?: DocumentStreamQuery | null;
};

const DOCUMENT_FORM_LABELS: Record<string, string> = {
  product_design: 'Product Design',
  product_performance: 'Product Performance',
  process_manufacturing: 'Manufacturing Process',
  process_waste_management: 'Waste Management',
  process_life_cycle_approach: 'Life Cycle Approach',
  process_product_stewardship: 'Product Stewardship',
  process_innovation: 'Innovation',
};

function coercePaymentFileRef(value: unknown): string {
  if (typeof value === 'string') return value.trim();
  if (!value || typeof value !== 'object') return '';
  const o = value as Record<string, unknown>;
  for (const key of ['url', 'href', 'path', 'location', 'fileUrl', 'file_url', 'key']) {
    const nested = o[key];
    if (typeof nested === 'string' && nested.trim()) return nested.trim();
  }
  return '';
}

export function pickPaymentFileRef(row: Record<string, unknown>, keys: readonly string[]): string {
  for (const key of keys) {
    const ref = coercePaymentFileRef(row[key]);
    if (ref) return ref;
  }
  return '';
}

export const PAYMENT_FILE_FIELD_KEYS = {
  proposal: [
    'proposalFile',
    'proposal_file',
    'proposalFileDetails',
    'proposal_file_details',
    'proposalFileName',
    'proposal_file_name',
  ],
  tds: ['tdsFile', 'tds_file', 'tdsFileUpload', 'tds_file_upload', 'tdsDocument', 'tds_document'],
  cheque: [
    'chequeOrDdFile',
    'cheque_or_dd_file',
    'chequeOrDdImage',
    'cheque_or_dd_image',
    'paymentChequeImage',
    'payment_cheque_image',
  ],
} as const;

export function pickPaymentSlotFileRef(
  payment: Record<string, unknown> | null | undefined,
  slot: keyof typeof PAYMENT_FILE_FIELD_KEYS
): string {
  if (!payment) return '';
  return pickPaymentFileRef(payment, PAYMENT_FILE_FIELD_KEYS[slot]);
}

function pickUploadedAtMs(doc: UrnDocumentRecordInput): number {
  for (const key of ['updatedAt', 'updated_at', 'createdAt', 'created_at', 'createdDate', 'updatedDate'] as const) {
    const raw = doc[key];
    if (typeof raw === 'string' && raw.trim()) {
      const ms = Date.parse(raw.trim());
      if (Number.isFinite(ms)) return ms;
    }
  }
  const pid = doc.productDocumentId ?? doc.product_document_id;
  if (typeof pid === 'number' && Number.isFinite(pid) && pid > 0) return pid;
  return 0;
}

/** JS Date max is ~8.64e15 ms — values above that (e.g. sort sentinels) must not call toISOString(). */
export function uploadedAtMsToIsoString(uploadedAtMs: number | undefined): string | undefined {
  if (uploadedAtMs == null || !Number.isFinite(uploadedAtMs) || uploadedAtMs <= 0) return undefined;
  if (uploadedAtMs > 8_640_000_000_000_000) return undefined;
  const ms = new Date(uploadedAtMs).getTime();
  if (!Number.isFinite(ms)) return undefined;
  return new Date(ms).toISOString();
}

const QUICK_VIEW_DOCUMENT_TAB_ORDER: Record<string, number> = {
  payment: 10,
  product_design: 20,
  product_performance: 30,
  raw_materials: 40,
  process_manufacturing: 50,
  process_waste_management: 60,
  process_life_cycle_approach: 70,
  process_product_stewardship: 80,
  process_innovation: 90,
};

function quickViewTabOrderForDocument(doc: UrnCertificationDocument): number {
  if (doc.sectionLabel.startsWith('Payment')) return QUICK_VIEW_DOCUMENT_TAB_ORDER.payment;
  const form = (doc.documentForm ?? '').trim().toLowerCase();
  if (form.startsWith('raw_materials')) return QUICK_VIEW_DOCUMENT_TAB_ORDER.raw_materials;
  return QUICK_VIEW_DOCUMENT_TAB_ORDER[form] ?? 999;
}

export function sortCertificationDocumentsForQuickView(
  docs: UrnCertificationDocument[],
): UrnCertificationDocument[] {
  return [...docs].sort((a, b) => {
    const tabOrder = quickViewTabOrderForDocument(a) - quickViewTabOrderForDocument(b);
    if (tabOrder !== 0) return tabOrder;
    const subOrder = a.subsectionLabel.localeCompare(b.subsectionLabel);
    if (subOrder !== 0) return subOrder;
    const idDiff = (b.productDocumentId ?? b.uploadedAtMs ?? 0) - (a.productDocumentId ?? a.uploadedAtMs ?? 0);
    if (idDiff !== 0) return idDiff;
    return a.originalName.localeCompare(b.originalName);
  });
}

function isDocumentArrayKey(key: string): boolean {
  return (
    key.endsWith('_documents') ||
    key.endsWith('_documents_bucket') ||
    key === 'documents' ||
    key === 'all_urn_product_documents'
  );
}

export function findUrnPaymentByKind(
  payments: Array<Record<string, unknown>>,
  kind: 'registration' | 'certification',
): Record<string, unknown> | undefined {
  return payments.find((row) => {
    const text = [row.feeType, row.paymentType, row.feeTypeLabel]
      .map((v) => (typeof v === 'string' ? v : ''))
      .join(' ')
      .toLowerCase();
    return text.includes(kind);
  });
}

function formatSnakeLabel(value: string): string {
  return value
    .trim()
    .replace(/_/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function sectionLabelFromDocumentForm(form: string): string {
  const f = form.trim().toLowerCase();
  if (!f) return 'Certification';
  if (DOCUMENT_FORM_LABELS[f]) return DOCUMENT_FORM_LABELS[f];
  if (f.startsWith('raw_materials')) {
    const tail = f.replace(/^raw_materials_?/, '');
    if (!tail) return 'Raw Materials';
    return `Raw Materials — ${formatSnakeLabel(tail)}`;
  }
  return formatSnakeLabel(f);
}

export function isLikelyUploadedFilePath(value: string): boolean {
  const s = value.trim();
  if (!s) return false;
  if (/^https?:\/\//i.test(s) || s.startsWith('//')) return true;
  if (/^\/upload/i.test(s) || /^uploads?\//i.test(s)) return true;
  if (/cloudfront\.net|amazonaws\.com|\/storage\//i.test(s)) return true;
  if (/\.(pdf|png|jpe?g|gif|webp|docx?|xlsx?|csv|zip|pptx?)$/i.test(s)) return true;
  if (s.includes('/') && !/\s/.test(s) && s.length > 4) return true;
  return false;
}

function fileBasename(path: string): string {
  const normalized = path.replace(/\\/g, '/');
  const parts = normalized.split('/').filter(Boolean);
  return parts[parts.length - 1] || path;
}

function documentDedupeKey(parts: Array<string | number | null | undefined>): string {
  return parts.map((p) => String(p ?? '').trim()).join('|');
}

function pickDocumentLink(doc: UrnDocumentRecordInput): string {
  return (
    (doc.documentLink || '').trim() ||
    (doc.document_link || '').trim() ||
    (doc.document_url || '').trim()
  );
}

function pickDocumentForm(doc: UrnDocumentRecordInput): string {
  return (doc.documentForm || doc.document_form || '').trim();
}

function pickDocumentSubsection(doc: UrnDocumentRecordInput): string {
  return (doc.documentFormSubsection || doc.document_form_subsection || '').trim();
}

/** All record objects that may hold `*_documents` arrays for one URN. */
export function buildVendorUrnDetailSources(urnData: Record<string, unknown> | null): Record<string, unknown>[] {
  if (!urnData) return [];

  const sources: Record<string, unknown>[] = [urnData];

  const productDetails = urnData.product_details;
  if (productDetails && typeof productDetails === 'object' && !Array.isArray(productDetails)) {
    sources.push(productDetails as Record<string, unknown>);
  }

  const list = urnData.product_details_list;
  if (Array.isArray(list)) {
    for (const entry of list) {
      if (entry && typeof entry === 'object') {
        sources.push(entry as Record<string, unknown>);
      }
    }
  }

  return sources;
}

function isDeletedDocument(doc: UrnDocumentRecordInput): boolean {
  return doc.isDeleted === true || doc.is_deleted === true;
}

function streamDedupeKey(doc: UrnCertificationDocument): string | null {
  const q = doc.streamQuery;
  if (!q) return null;
  return [
    q.urnNo,
    q.processType ?? 'initial',
    q.renewalCycleId ?? '',
    q.sectionKey,
    q.subsectionKey ?? '',
    q.slotKey,
  ].join('|');
}

function shouldDedupeDocByStream(doc: UrnCertificationDocument): boolean {
  const section = (doc.streamQuery?.sectionKey ?? '').trim();
  if (!doc.streamQuery || section === 'product_design') return false;
  if (section === 'payment') return true;
  if (isSubsectionTagSlotSection(section)) return true;
  return isCertificationSubsectionSlotSection(section);
}

function preferNewerCertificationDoc(
  prev: UrnCertificationDocument,
  curr: UrnCertificationDocument,
): UrnCertificationDocument {
  const prevMs = prev.uploadedAtMs ?? 0;
  const currMs = curr.uploadedAtMs ?? 0;
  if (currMs !== prevMs) return currMs > prevMs ? curr : prev;
  return (curr.productDocumentId ?? 0) >= (prev.productDocumentId ?? 0) ? curr : prev;
}

/** One live row per version stream — latest upload wins (renewal replaces cert uploads). */
function dedupeCertificationDocsByStream(docs: UrnCertificationDocument[]): UrnCertificationDocument[] {
  const latestByStream = new Map<string, UrnCertificationDocument>();
  const withoutStream: UrnCertificationDocument[] = [];

  for (const doc of docs) {
    const key = streamDedupeKey(doc);
    if (!key || !shouldDedupeDocByStream(doc)) {
      withoutStream.push(doc);
      continue;
    }
    const prev = latestByStream.get(key);
    latestByStream.set(key, prev ? preferNewerCertificationDoc(prev, doc) : doc);
  }

  return [...withoutStream, ...latestByStream.values()];
}

function pushCertificationDocument(
  seen: Set<string>,
  out: UrnCertificationDocument[],
  input: {
    sourcePath: string;
    sectionLabel: string;
    subsectionLabel: string;
    eoiNo?: string;
    originalName?: string;
    storedName?: string;
    _id?: string;
    productDocumentId?: number;
    documentForm?: string;
    uploadedAtMs?: number;
    __pendingUpload?: boolean;
    streamQuery?: DocumentStreamQuery | null;
  }
): void {
  const sourcePath = input.sourcePath.trim();
  const pending = input.__pendingUpload === true;
  if (!pending && (!sourcePath || !isLikelyUploadedFilePath(sourcePath))) return;

  const key = documentDedupeKey([
    input._id,
    input.productDocumentId,
    sourcePath,
    input.sectionLabel,
    input.subsectionLabel,
    input.originalName,
    input.storedName,
    pending ? 'pending' : '',
  ]);
  if (seen.has(key)) return;
  seen.add(key);

  out.push({
    id: key,
    sectionLabel: input.sectionLabel,
    subsectionLabel: input.subsectionLabel || '—',
    eoiNo: (input.eoiNo || '').trim() || '—',
    previewUrl: sourcePath ? resolveUrnDocumentUrl(sourcePath) : '',
    originalName:
      (input.originalName || '').trim() ||
      (sourcePath ? fileBasename(sourcePath) : '') ||
      '—',
    storedName:
      (input.storedName || '').trim() ||
      (sourcePath ? fileBasename(sourcePath) : '') ||
      '—',
    sourcePath,
    productDocumentId: input.productDocumentId,
    documentForm: input.documentForm,
    uploadedAtMs: input.uploadedAtMs,
    __pendingUpload: pending,
    streamQuery: input.streamQuery ?? null,
  });
}

function pushFromUrnDocumentRecord(
  seen: Set<string>,
  out: UrnCertificationDocument[],
  doc: UrnDocumentRecordInput,
  streamCtx?: DocumentStreamContext | null,
): void {
  if (isDeletedDocument(doc)) return;
  const link = pickDocumentLink(doc);
  if (!link) return;
  const form = pickDocumentForm(doc);
  const subsection = pickDocumentSubsection(doc);
  const documentTag = doc.documentTag ?? doc.document_tag;
  const productDocumentId = doc.productDocumentId ?? doc.product_document_id;
  const streamQuery =
    streamCtx?.urnNo && form
      ? buildStreamQueryForCertificationDoc(
          {
            productDocumentId,
            documentForm: form,
            documentFormSubsection: subsection || undefined,
            documentTag,
          },
          streamCtx,
          { sectionKey: form },
        )
      : null;
  pushCertificationDocument(seen, out, {
    _id: doc._id,
    productDocumentId,
    sourcePath: link,
    sectionLabel: sectionLabelFromDocumentForm(form),
    subsectionLabel: subsection ? formatSnakeLabel(subsection) : '—',
    eoiNo: doc.eoiNo,
    originalName: doc.documentOriginalName || doc.document_original_name,
    storedName: doc.documentName || doc.document_name || doc.urnNo,
    documentForm: form || undefined,
    uploadedAtMs: pickUploadedAtMs(doc),
    streamQuery,
  });
}

function collectDocumentsFromDetailsItem(
  seen: Set<string>,
  out: UrnCertificationDocument[],
  item: Record<string, unknown>,
  useMasterDocumentList: boolean,
  streamCtx?: DocumentStreamContext | null,
): void {
  if (useMasterDocumentList) {
    const allUrnDocs = item.all_urn_product_documents;
    if (Array.isArray(allUrnDocs)) {
      for (const entry of allUrnDocs) {
        if (!entry || typeof entry !== 'object') continue;
        pushFromUrnDocumentRecord(seen, out, entry as UrnDocumentRecordInput, streamCtx);
      }
    }
    return;
  }

  for (const [key, value] of Object.entries(item)) {
    if (!isDocumentArrayKey(key) || key === 'all_urn_product_documents' || !Array.isArray(value)) continue;
    for (const entry of value) {
      if (!entry || typeof entry !== 'object') continue;
      pushFromUrnDocumentRecord(seen, out, entry as UrnDocumentRecordInput, streamCtx);
    }
  }
}

function collectPaymentFiles(
  seen: Set<string>,
  out: UrnCertificationDocument[],
  paymentFiles: UrnPaymentFileInput[],
  streamCtx?: DocumentStreamContext | null,
): void {
  const latestBySlot = new Map<string, UrnPaymentFileInput>();
  for (const file of paymentFiles) {
    const slotId = `${file.sectionLabel}|${file.subsectionLabel}|${file.slotKey ?? file.path}`;
    latestBySlot.set(slotId, file);
  }

  for (const file of latestBySlot.values()) {
    const streamQuery =
      streamCtx?.urnNo && file.slotKey
        ? streamQueryFromPaymentFile(
            { paymentType: file.paymentType, urnNo: streamCtx.urnNo },
            file.slotKey,
            streamCtx,
          )
        : null;
    pushCertificationDocument(seen, out, {
      sourcePath: file.path,
      sectionLabel: file.sectionLabel,
      subsectionLabel: file.subsectionLabel,
      originalName: fileBasename(file.path),
      storedName: fileBasename(file.path),
      documentForm: 'payment',
      streamQuery,
    });
  }
}

/** All certification uploads across process tabs and payment proposals for a URN. */
export function collectUrnCertificationDocuments(
  detailSources: Array<Record<string, unknown>>,
  paymentFiles: UrnPaymentFileInput[] = [],
  streamCtx?: DocumentStreamContext | null,
): UrnCertificationDocument[] {
  const seen = new Set<string>();
  const out: UrnCertificationDocument[] = [];

  const useMasterDocumentList = detailSources.some(
    (item) =>
      Array.isArray(item.all_urn_product_documents) && item.all_urn_product_documents.length > 0,
  );

  for (const item of detailSources) {
    collectDocumentsFromDetailsItem(seen, out, item, useMasterDocumentList, streamCtx);
  }
  collectPaymentFiles(seen, out, paymentFiles, streamCtx);

  return sortCertificationDocumentsForQuickView(dedupeCertificationDocsByStream(out));
}

export function buildPaymentFileInputs(payments: Array<Record<string, unknown>>): UrnPaymentFileInput[] {
  const bySlot = new Map<string, UrnPaymentFileInput>();

  for (const row of payments) {
    const category = [row.feeType, row.paymentType, row.feeTypeLabel]
      .map((v) => (typeof v === 'string' ? v : ''))
      .join(' ')
      .toLowerCase();
    let paymentType = String(row.paymentType ?? row.payment_type ?? '').trim();
    if (!paymentType) {
      if (category.includes('certification')) paymentType = 'certification';
      else if (category.includes('registration')) paymentType = 'registration';
    }
    const sectionLabel = category.includes('certification')
      ? 'Payment — Certification'
      : category.includes('registration')
        ? 'Payment — Registration'
        : paymentType === 'certification'
          ? 'Payment — Certification'
          : paymentType === 'registration'
            ? 'Payment — Registration'
            : 'Payment';

    const candidates: Array<{
      path: string;
      subsectionLabel: string;
      slotKey: PaymentDocumentSlotKey;
    }> = [
      { path: pickPaymentFileRef(row, PAYMENT_FILE_FIELD_KEYS.proposal), subsectionLabel: 'Proposal file', slotKey: 'proposalFile' },
      { path: pickPaymentFileRef(row, PAYMENT_FILE_FIELD_KEYS.tds), subsectionLabel: 'TDS file', slotKey: 'tdsFile' },
      { path: pickPaymentFileRef(row, PAYMENT_FILE_FIELD_KEYS.cheque), subsectionLabel: 'Cheque / DD file', slotKey: 'chequeOrDdFile' },
    ];

    for (const { path: rawPath, subsectionLabel, slotKey } of candidates) {
      const path = rawPath.trim();
      if (!path || !isLikelyUploadedFilePath(path)) continue;
      const slotId = `${sectionLabel}|${subsectionLabel}|${slotKey}`;
      bySlot.set(slotId, { path, sectionLabel, subsectionLabel, slotKey, paymentType });
    }
  }

  return Array.from(bySlot.values());
}

export function paymentRowQuoteTotal(row: Record<string, unknown> | undefined | null): number {
  if (!row) return 0;
  const direct = Number(row.quoteTotal ?? row.totalAmount);
  if (Number.isFinite(direct) && direct > 0) return direct;
  const q = Number(row.quoteAmount ?? row.quotedAmount);
  const gst = Number(row.quoteGstAmount ?? row.gstAmount ?? 0);
  const tds = Number(row.quoteTdsAmount ?? row.tdsAmount ?? 0);
  if (Number.isFinite(q)) {
    return Math.max(0, q + (Number.isFinite(gst) ? gst : 0) - (Number.isFinite(tds) ? tds : 0));
  }
  return 0;
}

export function mapCertificationDocumentToQuickViewRow(doc: UrnCertificationDocument): Record<string, unknown> {
  return {
    documentLink: doc.sourcePath,
    previewUrl: doc.previewUrl,
    documentOriginalName: doc.originalName,
    documentName: doc.storedName,
    productDocumentId: doc.productDocumentId,
    documentForm: doc.documentForm,
    parameter: `${doc.sectionLabel} — ${doc.subsectionLabel}`,
    createdAt: uploadedAtMsToIsoString(doc.uploadedAtMs),
    __pendingUpload: doc.__pendingUpload === true,
    __quickViewSourceKey: doc.documentForm ?? 'documents',
  };
}

/** Human-readable Parameter column for Quick View document rows. */
export function quickViewParameterFromDocument(
  doc: UrnDocumentRecordInput,
  sourceKey?: string
): string {
  const form = pickDocumentForm(doc);
  const subsection = pickDocumentSubsection(doc);
  const section = form
    ? sectionLabelFromDocumentForm(form)
    : formatSnakeLabel((sourceKey || '').replace(/_documents$/, '') || 'Document');
  return subsection ? `${section} — ${formatSnakeLabel(subsection)}` : section;
}
