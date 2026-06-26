import type { AxiosError } from "axios";
import { postMultipart } from "@/lib/api";
import { formatApiError } from "@/lib/formatApiError";
import { resolveUploadFileUrl } from "@/lib/uploadFileUrl";
import {
  getStandardDocumentFileError,
  isStandardDocumentFileAllowed,
  STANDARD_DOCUMENT_ACCEPT_STRING,
  STANDARD_DOCUMENT_USER_MESSAGE,
} from "@/lib/standardDocumentUpload";

/** Stored on URN product documents after admin upload. */
export const URN_ASSESSMENT_REPORT_DOCUMENT_FORM = "certification_admin";
export const URN_ASSESSMENT_REPORT_DOCUMENT_SUBSECTION = "assessment_report";

export const URN_ASSESSMENT_REPORT_UPLOAD_FIELD = "assessmentReportFile";

export const URN_ASSESSMENT_REPORT_FILE_ACCEPT = STANDARD_DOCUMENT_ACCEPT_STRING;

export const URN_ASSESSMENT_REPORT_REJECT_MESSAGE = STANDARD_DOCUMENT_USER_MESSAGE;

/** Assessment report upload is allowed once the URN is certified (status 11+). */
export const URN_STATUS_ASSESSMENT_REPORT_UPLOAD_MIN = 11;

export function canUploadUrnAssessmentReport(urnStatus: number | null | undefined): boolean {
  if (urnStatus == null || !Number.isFinite(Number(urnStatus))) return false;
  return Number(urnStatus) >= URN_STATUS_ASSESSMENT_REPORT_UPLOAD_MIN;
}

/** @deprecated Use `URN_ASSESSMENT_REPORT_FILE_ACCEPT` */
export const URN_ASSESSMENT_REPORT_ALLOWED_EXTENSIONS = [
  ".pdf",
  ".jpg",
  ".jpeg",
  ".png",
  ".doc",
  ".docx",
] as const;

/** Default: `POST urn-assessment-report` with multipart `urnNo` + file. Legacy path-param route still supported via env. */
export const ADMIN_URN_ASSESSMENT_REPORT_PATH =
  (typeof process !== "undefined" && process.env.NEXT_PUBLIC_ADMIN_URN_ASSESSMENT_REPORT_PATH?.trim()) ||
  "/api/admin/products/urn-assessment-report";

/** @deprecated Use `ADMIN_URN_ASSESSMENT_REPORT_PATH` */
export const ADMIN_URN_ASSESSMENT_REPORT_PATH_TEMPLATE = ADMIN_URN_ASSESSMENT_REPORT_PATH;

export function adminUrnAssessmentReportPath(
  urnNo: string,
  template: string = ADMIN_URN_ASSESSMENT_REPORT_PATH_TEMPLATE
): string {
  const trimmed = urnNo.trim();
  if (/\{urn(_no)?\}/i.test(template)) {
    return template.replace(/\{urn(_no)?\}/gi, encodeURIComponent(trimmed));
  }
  return template;
}

export type UrnAssessmentReportDocument = {
  productDocumentId?: number;
  documentLink: string;
  previewUrl: string;
  documentOriginalName: string;
  createdDate?: string;
};

/** Standard portal document formats for assessment report upload. */
export function isUrnAssessmentReportFileAllowed(file: File): boolean {
  return isStandardDocumentFileAllowed(file);
}

export function getUrnAssessmentReportFileError(file: File | null | undefined): string | undefined {
  return getStandardDocumentFileError(file);
}

export function formatUrnAssessmentReportUploadError(error: AxiosError): string {
  const message = formatApiError(error).trim();
  const lower = message.toLowerCase();
  if (error.response?.status === 400 && lower.includes("not certified")) {
    return "This URN is not certified yet. Complete certification before uploading the assessment report.";
  }
  if (error.response?.status === 400 && (lower.includes("zip") || lower.includes("folder"))) {
    return URN_ASSESSMENT_REPORT_REJECT_MESSAGE;
  }
  return message || "Failed to upload assessment report.";
}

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
    previewUrl: resolveUploadFileUrl(link),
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

/** Latest admin assessment report on a URN details payload (admin or vendor). */
export function findUrnAssessmentReportDocument(sources: unknown[]): UrnAssessmentReportDocument | null {
  type BestMatch = { doc: UrnAssessmentReportDocument; ts: number };
  const best: { value: BestMatch | null } = { value: null };

  const consider = (doc: UrnAssessmentReportDocument, ts: number) => {
    if (!best.value || ts >= best.value.ts) best.value = { doc, ts };
  };

  const visit = (raw: unknown) => {
    if (!raw || typeof raw !== "object") return;
    const rec = raw as Record<string, unknown>;

    const direct = rec.urn_assessment_report ?? rec.urnAssessmentReport;
    if (direct && typeof direct === "object") {
      const parsed = toAssessmentReportDocument(direct as Record<string, unknown>);
      if (parsed) consider(parsed, documentTimestamp(direct as Record<string, unknown>));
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
        if (parsed) consider(parsed, documentTimestamp(productDetails as Record<string, unknown>));
      }
    }

    for (const list of collectDocumentArrays(rec)) {
      for (const entry of list) {
        if (!isAssessmentReportDocument(entry)) continue;
        const parsed = toAssessmentReportDocument(entry);
        if (!parsed) continue;
        consider(parsed, documentTimestamp(entry));
      }
    }
  };

  for (const source of sources) visit(source);
  return best.value?.doc ?? null;
}

function parseUploadResponseDocument(data: unknown): UrnAssessmentReportDocument | null {
  if (!data || typeof data !== "object") return null;
  const root = data as Record<string, unknown>;
  const candidates: unknown[] = [
    root,
    root.data,
    root.document,
    root.assessmentReport,
    root.assessment_report,
    root.urnAssessmentReport,
    root.urn_assessment_report,
  ];
  if (root.data && typeof root.data === "object") {
    const nested = root.data as Record<string, unknown>;
    candidates.push(
      nested.document,
      nested.assessmentReport,
      nested.assessment_report,
      nested.urnAssessmentReport,
      nested.urn_assessment_report
    );
    const url = String(nested.assessmentReportUrl ?? nested.assessment_report_url ?? "").trim();
    if (url) {
      candidates.push({
        documentForm: URN_ASSESSMENT_REPORT_DOCUMENT_FORM,
        documentFormSubsection: URN_ASSESSMENT_REPORT_DOCUMENT_SUBSECTION,
        documentLink: url,
        documentOriginalName: String(nested.assessmentReportFileName ?? "").trim() || undefined,
      });
    }
  }
  for (const candidate of candidates) {
    if (!candidate || typeof candidate !== "object") continue;
    const rec = candidate as Record<string, unknown>;
    if (isAssessmentReportDocument(rec) || pickDocumentLink(rec)) {
      const parsed = toAssessmentReportDocument(rec);
      if (parsed) return parsed;
    }
  }
  return findUrnAssessmentReportDocument([root]);
}

export async function uploadAdminUrnAssessmentReport(
  urnNo: string,
  file: File
): Promise<UrnAssessmentReportDocument | null> {
  if (!isUrnAssessmentReportFileAllowed(file)) {
    throw new Error(URN_ASSESSMENT_REPORT_REJECT_MESSAGE);
  }
  const payload = new FormData();
  payload.append(URN_ASSESSMENT_REPORT_UPLOAD_FIELD, file);
  const path = adminUrnAssessmentReportPath(urnNo);
  if (!/\{urn(_no)?\}/i.test(ADMIN_URN_ASSESSMENT_REPORT_PATH_TEMPLATE)) {
    payload.append("urnNo", urnNo.trim());
  }
  const { data } = await postMultipart<unknown>(path, payload, { timeoutMs: 120_000 });
  return parseUploadResponseDocument(data);
}
