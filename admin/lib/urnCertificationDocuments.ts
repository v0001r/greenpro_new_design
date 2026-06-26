import {
  type DocumentStreamContext,
  type DocumentStreamQuery,
  type PaymentDocumentSlotKey,
  buildStreamQueryForCertificationDoc,
  isCertificationSubsectionSlotSection,
  isSubsectionTagSlotSection,
  streamQueryFromPaymentFile,
} from "@/lib/documentStream";
import { PAYMENT_FILE_FIELD_KEYS, pickPaymentFileRef, resolveUploadFileUrl } from "@/lib/uploadFileUrl";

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
  documentTag?: string | null;
  document_tag?: string | null;
  isDeleted?: boolean;
  is_deleted?: boolean;
  urnNo?: string;
  eoiNo?: string;
};

export type UrnPaymentFileInput = {
  path: string;
  sectionLabel: string;
  subsectionLabel: string;
  slotKey: PaymentDocumentSlotKey;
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
  /** When set, Quick View / tab tables can load version history (v1, v2, …). */
  streamQuery?: DocumentStreamQuery | null;
};

/** Document arrays already merged for tab views (productDesignBundle, processBundles, etc.). */
export type UrnCertificationBundleDocuments = {
  productDesign?: UrnDocumentRecordInput[];
  productPerformance?: UrnDocumentRecordInput[];
  rawHazardous?: UrnDocumentRecordInput[];
  rawMaterials?: UrnDocumentRecordInput[];
  processManufacturing?: UrnDocumentRecordInput[];
  processWasteManagement?: UrnDocumentRecordInput[];
  processLifeCycle?: UrnDocumentRecordInput[];
  processProductStewardship?: UrnDocumentRecordInput[];
  processInnovation?: UrnDocumentRecordInput[];
};

const DOCUMENT_FORM_LABELS: Record<string, string> = {
  product_design: "Product Design",
  product_performance: "Product Performance",
  process_manufacturing: "Manufacturing Process",
  process_waste_management: "Waste Management",
  process_life_cycle_approach: "Life Cycle Approach",
  process_product_stewardship: "Product Stewardship",
  process_innovation: "Innovation",
  certification_admin: "Certification",
};

/** Legacy / alternate keys stored before section keys were normalized. */
const DOCUMENT_FORM_ALIASES: Record<string, string> = {
  life_cycle_approach: "process_life_cycle_approach",
  lifecycle_approach: "process_life_cycle_approach",
  process_lifecycle_approach: "process_life_cycle_approach",
};

function pickUploadedAtMs(doc: UrnDocumentRecordInput): number {
  const rec = doc as Record<string, unknown>;
  for (const key of ["updatedAt", "updated_at", "createdAt", "created_at", "createdDate", "updatedDate"]) {
    const raw = rec[key];
    if (typeof raw === "string" && raw.trim()) {
      const ms = Date.parse(raw.trim());
      if (Number.isFinite(ms)) return ms;
    }
  }
  const pid = doc.productDocumentId ?? doc.product_document_id;
  if (typeof pid === "number" && Number.isFinite(pid)) return pid;
  return 0;
}

/** Tab order for Quick View document list — mirrors sidebar process tabs. */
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
  certification_admin: 100,
};

function normalizeDocumentFormKey(form: string): string {
  const raw = form.trim().toLowerCase();
  return DOCUMENT_FORM_ALIASES[raw] ?? raw;
}

function quickViewTabOrderForDocument(doc: UrnCertificationDocument): number {
  if (doc.sectionLabel.startsWith("Payment")) return QUICK_VIEW_DOCUMENT_TAB_ORDER.payment;
  const form = normalizeDocumentFormKey(doc.documentForm ?? doc.streamQuery?.sectionKey ?? "");
  if (form.startsWith("raw_materials")) return QUICK_VIEW_DOCUMENT_TAB_ORDER.raw_materials;
  return QUICK_VIEW_DOCUMENT_TAB_ORDER[form] ?? 999;
}

function formatSnakeLabel(value: string): string {
  return value
    .trim()
    .replace(/_/g, " ")
    .replace(/\s+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function sectionLabelFromDocumentForm(form: string): string {
  const raw = form.trim().toLowerCase();
  const f = DOCUMENT_FORM_ALIASES[raw] ?? raw;
  if (!f) return "Certification";
  if (DOCUMENT_FORM_LABELS[f]) return DOCUMENT_FORM_LABELS[f];
  if (f.startsWith("raw_materials")) {
    const tail = f.replace(/^raw_materials_?/, "");
    if (!tail) return "Raw Materials";
    return `Raw Materials — ${formatSnakeLabel(tail)}`;
  }
  return formatSnakeLabel(f);
}

export function isLikelyUploadedFilePath(value: string): boolean {
  const s = value.trim();
  if (!s) return false;
  if (/^https?:\/\//i.test(s) || s.startsWith("//")) return true;
  if (/^\/upload/i.test(s) || /^uploads?\//i.test(s)) return true;
  if (/cloudfront\.net|amazonaws\.com|\/storage\//i.test(s)) return true;
  if (/\.(pdf|png|jpe?g|gif|webp|docx?|xlsx?|csv|zip|pptx?)$/i.test(s)) return true;
  if (s.includes("/") && !/\s/.test(s) && s.length > 4) return true;
  return false;
}

function fileBasename(path: string): string {
  const normalized = path.replace(/\\/g, "/");
  const parts = normalized.split("/").filter(Boolean);
  return parts[parts.length - 1] || path;
}

function resolveDocumentUrl(link: string): string {
  return resolveUploadFileUrl(link);
}

function documentDedupeKey(parts: Array<string | number | null | undefined>): string {
  return parts.map((p) => String(p ?? "").trim()).join("|");
}

function pickDocumentLink(doc: UrnDocumentRecordInput): string {
  const rec = doc as Record<string, unknown>;
  return (
    (doc.documentLink || "").trim() ||
    (doc.document_link || "").trim() ||
    (doc.document_url || "").trim() ||
    (typeof rec.previewUrl === "string" ? rec.previewUrl : "").trim() ||
    (typeof rec.preview_url === "string" ? rec.preview_url : "").trim()
  );
}

function pickDocumentForm(doc: UrnDocumentRecordInput): string {
  return (doc.documentForm || doc.document_form || "").trim();
}

function pickDocumentSubsection(doc: UrnDocumentRecordInput): string {
  return (doc.documentFormSubsection || doc.document_form_subsection || "").trim();
}

function pickDocumentTag(doc: UrnDocumentRecordInput): string | null {
  const tag = (doc.documentTag ?? doc.document_tag ?? "").trim();
  return tag || null;
}

function isDeletedDocument(doc: UrnDocumentRecordInput): boolean {
  return doc.isDeleted === true || doc.is_deleted === true;
}

function streamDedupeKey(doc: UrnCertificationDocument): string | null {
  const q = doc.streamQuery;
  if (!q) return null;
  return [
    q.urnNo,
    q.processType ?? "initial",
    q.renewalCycleId ?? "",
    q.sectionKey,
    q.subsectionKey ?? "",
    q.slotKey,
  ].join("|");
}

function shouldDedupeDocByStream(doc: UrnCertificationDocument): boolean {
  const section = (doc.streamQuery?.sectionKey ?? "").trim();
  if (!doc.streamQuery || section === "product_design") return false;
  if (section === "payment") return true;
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

/** One live row per version stream where slots are single-file (payment, innovation tag). */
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
    streamQuery?: DocumentStreamQuery | null;
  }
): void {
  const sourcePath = input.sourcePath.trim();
  if (!sourcePath || !isLikelyUploadedFilePath(sourcePath)) return;

  const key = documentDedupeKey([
    input._id,
    input.productDocumentId,
    sourcePath,
    input.sectionLabel,
    input.subsectionLabel,
    input.originalName,
    input.storedName,
  ]);
  if (seen.has(key)) return;
  seen.add(key);

  out.push({
    id: key,
    sectionLabel: input.sectionLabel,
    subsectionLabel: input.subsectionLabel || "—",
    eoiNo: (input.eoiNo || "").trim() || "—",
    previewUrl: resolveDocumentUrl(sourcePath),
    originalName: (input.originalName || "").trim() || fileBasename(sourcePath) || "—",
    storedName: (input.storedName || "").trim() || fileBasename(sourcePath) || "—",
    sourcePath,
    productDocumentId: input.productDocumentId,
    documentForm: input.documentForm,
    uploadedAtMs: input.uploadedAtMs,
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
  const documentTag = pickDocumentTag(doc);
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
    subsectionLabel: subsection ? formatSnakeLabel(subsection) : "—",
    eoiNo: doc.eoiNo,
    originalName: doc.documentOriginalName || doc.document_original_name,
    storedName: doc.documentName || doc.document_name || doc.urnNo,
    documentForm: form || undefined,
    uploadedAtMs: pickUploadedAtMs(doc),
    streamQuery,
  });
}

function isDocumentArrayKey(key: string): boolean {
  return (
    key.endsWith("_documents") ||
    key.endsWith("_documents_bucket") ||
    key === "documents" ||
    key === "all_urn_product_documents"
  );
}

/** Objects that may contain `*_documents` arrays (root row, nested product_details, etc.). */
export function buildUrnDetailSourcesFromItem(item: Record<string, unknown>): Record<string, unknown>[] {
  const sources: Record<string, unknown>[] = [item];

  const productDetails = item.product_details;
  if (productDetails && typeof productDetails === "object" && !Array.isArray(productDetails)) {
    sources.push(productDetails as Record<string, unknown>);
  }

  const list = item.product_details_list;
  if (Array.isArray(list)) {
    for (const entry of list) {
      if (entry && typeof entry === "object") {
        sources.push(entry as Record<string, unknown>);
      }
    }
  }

  return sources;
}

function collectTestReportUploads(
  seen: Set<string>,
  out: UrnCertificationDocument[],
  item: Record<string, unknown>,
): void {
  const reports = item.product_performance_test_reports;
  if (!Array.isArray(reports)) return;

  for (const row of reports) {
    if (!row || typeof row !== "object") continue;
    const rec = row as Record<string, unknown>;
    const path = String(rec.testReportFileName ?? rec.test_report_file_name ?? "").trim();
    if (!path) continue;
    pushCertificationDocument(seen, out, {
      sourcePath: path,
      sectionLabel: "Product Performance",
      subsectionLabel: "Test report",
      eoiNo: String(rec.eoiNo ?? rec.eoi_no ?? "").trim(),
      originalName: path.split("/").pop() || path,
      storedName: path.split("/").pop() || path,
    });
  }
}

function collectDocumentsFromDetailsItem(
  seen: Set<string>,
  out: UrnCertificationDocument[],
  item: Record<string, unknown>,
  streamCtx?: DocumentStreamContext | null,
): void {
  for (const [key, value] of Object.entries(item)) {
    if (!isDocumentArrayKey(key) || !Array.isArray(value)) continue;
    for (const entry of value) {
      if (!entry || typeof entry !== "object") continue;
      pushFromUrnDocumentRecord(seen, out, entry as UrnDocumentRecordInput, streamCtx);
    }
  }
}

function appendBundleDocumentLists(
  seen: Set<string>,
  out: UrnCertificationDocument[],
  bundleDocs?: UrnCertificationBundleDocuments,
  streamCtx?: DocumentStreamContext | null,
): void {
  if (!bundleDocs) return;

  const lists: UrnDocumentRecordInput[][] = [
    bundleDocs.productDesign ?? [],
    bundleDocs.productPerformance ?? [],
    bundleDocs.rawHazardous ?? [],
    bundleDocs.rawMaterials ?? [],
    bundleDocs.processManufacturing ?? [],
    bundleDocs.processWasteManagement ?? [],
    bundleDocs.processLifeCycle ?? [],
    bundleDocs.processProductStewardship ?? [],
    bundleDocs.processInnovation ?? [],
  ];

  for (const list of lists) {
    for (const doc of list) {
      if (!doc || typeof doc !== "object") continue;
      pushFromUrnDocumentRecord(seen, out, doc, streamCtx);
    }
  }
}

function collectPaymentFiles(
  seen: Set<string>,
  out: UrnCertificationDocument[],
  paymentFiles: UrnPaymentFileInput[],
  streamCtx?: DocumentStreamContext | null,
): void {
  /** One row per payment slot (proposal / TDS / cheque) — latest path wins; older paths live in version history. */
  const latestBySlot = new Map<string, UrnPaymentFileInput>();
  for (const file of paymentFiles) {
    latestBySlot.set(`${file.sectionLabel}|${file.subsectionLabel}|${file.slotKey}`, file);
  }

  for (const file of latestBySlot.values()) {
    const streamQuery =
      streamCtx?.urnNo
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
      documentForm: "payment",
      streamQuery,
    });
  }
}

function sortCertificationDocuments(docs: UrnCertificationDocument[]): UrnCertificationDocument[] {
  return docs.sort((a, b) => {
    const section = a.sectionLabel.localeCompare(b.sectionLabel);
    if (section !== 0) return section;
    const sub = a.subsectionLabel.localeCompare(b.subsectionLabel);
    if (sub !== 0) return sub;
    return a.originalName.localeCompare(b.originalName);
  });
}

/** Quick View: tab order (Payment → Product Design → … → Innovation), latest upload first within each tab. */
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

/** All certification uploads across process tabs and payment proposals for a URN. */
export function collectUrnCertificationDocuments(
  detailsItems: Array<Record<string, unknown>>,
  paymentFiles: UrnPaymentFileInput[] = [],
  bundleDocs?: UrnCertificationBundleDocuments,
  streamCtx?: DocumentStreamContext | null,
): UrnCertificationDocument[] {
  const seen = new Set<string>();
  const out: UrnCertificationDocument[] = [];

  const useMasterDocumentList = detailsItems.some((item) =>
    buildUrnDetailSourcesFromItem(item).some(
      (source) =>
        Array.isArray(source.all_urn_product_documents) &&
        source.all_urn_product_documents.length > 0,
    ),
  );

  for (const item of detailsItems) {
    for (const source of buildUrnDetailSourcesFromItem(item)) {
      if (useMasterDocumentList) {
        const allUrnDocs = source.all_urn_product_documents;
        if (Array.isArray(allUrnDocs)) {
          for (const entry of allUrnDocs) {
            if (!entry || typeof entry !== "object") continue;
            pushFromUrnDocumentRecord(seen, out, entry as UrnDocumentRecordInput, streamCtx);
          }
        }
      } else {
        collectDocumentsFromDetailsItem(seen, out, source, streamCtx);
      }
      collectTestReportUploads(seen, out, source);
    }
  }

  appendBundleDocumentLists(seen, out, bundleDocs, streamCtx);
  collectPaymentFiles(seen, out, paymentFiles, streamCtx);

  return sortCertificationDocuments(dedupeCertificationDocsByStream(out));
}

export function buildPaymentFileInputs(
  payments: Array<Record<string, unknown>>
): UrnPaymentFileInput[] {
  const bySlot = new Map<string, UrnPaymentFileInput>();

  for (const row of payments) {
    const category = [row.feeType, row.paymentType, row.feeTypeLabel]
      .map((v) => (typeof v === "string" ? v : ""))
      .join(" ")
      .toLowerCase();
    let paymentType = String(row.paymentType ?? row.payment_type ?? "").trim();
    if (!paymentType) {
      if (category.includes("certification")) paymentType = "certification";
      else if (category.includes("registration")) paymentType = "registration";
      else if (category.includes("renew")) paymentType = "renew";
    }
    const sectionLabel = category.includes("certification")
      ? "Payment — Certification"
      : category.includes("registration")
        ? "Payment — Registration"
        : category.includes("renew") || paymentType === "renew"
          ? "Payment — Renewal"
          : "Payment";
    const candidates: Array<{
      path: string;
      subsectionLabel: string;
      slotKey: PaymentDocumentSlotKey;
    }> = [
      {
        path: pickPaymentFileRef(row, PAYMENT_FILE_FIELD_KEYS.proposal),
        subsectionLabel: "Proposal file",
        slotKey: "proposalFile",
      },
      {
        path: pickPaymentFileRef(row, PAYMENT_FILE_FIELD_KEYS.tds),
        subsectionLabel: "TDS file",
        slotKey: "tdsFile",
      },
      {
        path: pickPaymentFileRef(row, PAYMENT_FILE_FIELD_KEYS.cheque),
        subsectionLabel: "Cheque / DD file",
        slotKey: "chequeOrDdFile",
      },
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

function isPaymentCertificationDocument(doc: UrnCertificationDocument): boolean {
  return doc.sectionLabel.startsWith("Payment");
}

/**
 * Process-tab uploads in admin Quick View only after vendor submit-for-review.
 * Mirrors uncertified `areFormTabsEnabled` (status 4 or 6+) and renew admin tab unlock (15+).
 * Payment proposals / TDS / cheque files stay visible during earlier payment stages.
 */
export function shouldShowProcessDocumentsInAdminQuickView(
  urnStatus: number | null | undefined,
): boolean {
  const s = urnStatus == null || !Number.isFinite(Number(urnStatus)) ? null : Number(urnStatus);
  if (s === null) return false;

  if (s >= 12 && s <= 17) {
    return s >= 15;
  }

  return s === 4 || s >= 6;
}

export function filterCertificationDocumentsForAdminQuickView(
  docs: UrnCertificationDocument[],
  urnStatus: number | null | undefined,
): UrnCertificationDocument[] {
  if (shouldShowProcessDocumentsInAdminQuickView(urnStatus)) return docs;
  return docs.filter(isPaymentCertificationDocument);
}
