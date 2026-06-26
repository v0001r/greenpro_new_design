function resolveDocumentPreviewUrl(link: string): string {
  const s = link.trim();
  if (!s) return "";
  if (/^https?:\/\//i.test(s) || s.startsWith("//")) return s;
  const base = (process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:3000").replace(/\/+$/, "");
  return `${base}/${s.replace(/^\/+/, "")}`;
}

/** Stored on URN product documents after admin upload. */
export const URN_ASSESSMENT_REPORT_DOCUMENT_FORM = "certification_admin";
export const URN_ASSESSMENT_REPORT_DOCUMENT_SUBSECTION = "assessment_report";

export type UrnAssessmentReportDocument = {
  productDocumentId?: number;
  documentLink: string;
  previewUrl: string;
  documentOriginalName: string;
  createdDate?: string;
};

function pickDocumentLink(doc: Record<string, unknown>): string {
  return String(
    doc.documentLink ??
      doc.document_link ??
      doc.document_url ??
      doc.previewUrl ??
      doc.preview_url ??
      ""
  ).trim();
}

function pickOriginalName(doc: Record<string, unknown>, link: string): string {
  const name = String(
    doc.documentOriginalName ?? doc.document_original_name ?? doc.documentName ?? doc.document_name ?? ""
  ).trim();
  if (name) return name;
  const parts = link.replace(/\\/g, "/").split("/").filter(Boolean);
  return parts[parts.length - 1] || "Assessment report";
}

function isAssessmentReportDocument(doc: Record<string, unknown>): boolean {
  const form = String(doc.documentForm ?? doc.document_form ?? "")
    .trim()
    .toLowerCase();
  const sub = String(doc.documentFormSubsection ?? doc.document_form_subsection ?? "")
    .trim()
    .toLowerCase();
  return form === URN_ASSESSMENT_REPORT_DOCUMENT_FORM && sub === URN_ASSESSMENT_REPORT_DOCUMENT_SUBSECTION;
}

function toAssessmentReportDocument(doc: Record<string, unknown>): UrnAssessmentReportDocument | null {
  const link = pickDocumentLink(doc);
  if (!link) return null;
  const productDocumentIdRaw = doc.productDocumentId ?? doc.product_document_id;
  const productDocumentId =
    typeof productDocumentIdRaw === "number" && Number.isFinite(productDocumentIdRaw)
      ? productDocumentIdRaw
      : undefined;
  return {
    productDocumentId,
    documentLink: link,
    previewUrl: resolveDocumentPreviewUrl(link),
    documentOriginalName: pickOriginalName(doc, link),
    createdDate: String(doc.createdDate ?? doc.createdAt ?? doc.updatedDate ?? doc.updatedAt ?? "").trim() || undefined,
  };
}

function documentTimestamp(doc: Record<string, unknown>): number {
  const raw = doc.createdDate ?? doc.createdAt ?? doc.updatedDate ?? doc.updatedAt;
  if (!raw) return 0;
  const ms = new Date(String(raw)).getTime();
  return Number.isFinite(ms) ? ms : 0;
}

function collectDocumentArrays(source: Record<string, unknown>): Record<string, unknown>[][] {
  const lists: Record<string, unknown>[][] = [];
  for (const [key, value] of Object.entries(source)) {
    if (!Array.isArray(value)) continue;
    if (
      key.endsWith("_documents") ||
      key.endsWith("_documents_bucket") ||
      key === "documents" ||
      key === "all_urn_product_documents"
    ) {
      lists.push(value.filter((entry) => entry && typeof entry === "object") as Record<string, unknown>[]);
    }
  }
  return lists;
}

/** Latest admin assessment report on a URN details payload. */
export function findUrnAssessmentReportDocument(sources: unknown[]): UrnAssessmentReportDocument | null {
  let best: { doc: UrnAssessmentReportDocument; ts: number } | null = null;

  const visit = (raw: unknown) => {
    if (!raw || typeof raw !== "object") return;
    const rec = raw as Record<string, unknown>;

    const direct = rec.urn_assessment_report ?? rec.urnAssessmentReport;
    if (direct && typeof direct === "object") {
      const parsed = toAssessmentReportDocument(direct as Record<string, unknown>);
      if (parsed) {
        const ts = documentTimestamp(direct as Record<string, unknown>);
        if (!best || ts >= best.ts) best = { doc: parsed, ts };
      }
    }

    const productDetails = rec.product_details ?? rec.productDetails;
    if (productDetails && typeof productDetails === "object") {
      const url = String(
        (productDetails as Record<string, unknown>).assessmentReportUrl ??
          (productDetails as Record<string, unknown>).assessment_report_url ??
          ""
      ).trim();
      if (url) {
        const parsed = toAssessmentReportDocument({
          documentForm: URN_ASSESSMENT_REPORT_DOCUMENT_FORM,
          documentFormSubsection: URN_ASSESSMENT_REPORT_DOCUMENT_SUBSECTION,
          documentLink: url,
        });
        if (parsed) {
          const ts = documentTimestamp(productDetails as Record<string, unknown>);
          if (!best || ts >= best.ts) best = { doc: parsed, ts };
        }
      }
    }

    for (const list of collectDocumentArrays(rec)) {
      for (const entry of list) {
        if (!isAssessmentReportDocument(entry)) continue;
        const parsed = toAssessmentReportDocument(entry);
        if (!parsed) continue;
        const ts = documentTimestamp(entry);
        if (!best || ts >= best.ts) best = { doc: parsed, ts };
      }
    }
  };

  for (const source of sources) visit(source);
  return best?.doc ?? null;
}
