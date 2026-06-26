import type { DocumentStreamContext, DocumentStreamQuery } from "@/lib/documentStream";
import { buildStreamQueryForCertificationDoc, dedupeUrnDocRowsByStream } from "@/lib/documentStream";
import type { ReadOnlyUrnDocumentRow } from "@/components/products/uncertified/urn-process-blocks";
import { resolveUploadFileUrl } from "@/lib/uploadFileUrl";

type RenewDocRecord = Record<string, unknown>;

function readRenewDocProductDocumentId(d: RenewDocRecord): number | null {
  const raw = d.productDocumentId ?? d.product_document_id;
  if (typeof raw === "number" && Number.isFinite(raw)) return raw;
  if (typeof raw === "string" && raw.trim()) {
    const parsed = Number(raw.trim());
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

type RenewPerformanceDocRow = ReadOnlyUrnDocumentRow & { productDocumentId: number | null };

function streamQueryForRenewDoc(
  d: RenewDocRecord,
  ctx: DocumentStreamContext | null | undefined,
  sectionForm: string
): DocumentStreamQuery | undefined {
  if (!ctx?.urnNo) return undefined;
  const subsection = String(d.documentFormSubsection ?? d.document_form_subsection ?? "").trim();
  return (
    buildStreamQueryForCertificationDoc(
      {
        ...d,
        documentForm: String(d.documentForm ?? d.document_form ?? sectionForm),
        documentFormSubsection: subsection || undefined,
      },
      {
        urnNo: ctx.urnNo,
        processType: "renewal",
        renewalCycleId: ctx.renewalCycleId,
      },
      {
        sectionKey: sectionForm,
        subsectionOverride: subsection || undefined,
      }
    ) ?? undefined
  );
}

function dedupeRows(rows: Array<ReadOnlyUrnDocumentRow & { _id?: string; productDocumentId?: unknown }>) {
  const deduped = Array.from(
    new Map(
      rows.map((row) => {
        const key = [
          row._id ?? "",
          String(row.productDocumentId ?? ""),
          row.subsectionKey ?? "",
          row.previewUrl,
          row.originalName,
          row.storedName,
        ].join("|");
        return [key, row] as const;
      })
    ).values()
  );
  return deduped.map(({ previewUrl, originalName, storedName, subsectionKey, streamQuery }) => ({
    previewUrl,
    originalName,
    storedName,
    subsectionKey,
    streamQuery,
  }));
}

export function mapRenewDocsToRows(
  docs: RenewDocRecord[],
  sectionForm: string,
  subsection: string,
  ctx?: DocumentStreamContext | null
): ReadOnlyUrnDocumentRow[] {
  const needle = subsection.toLowerCase();
  const formNeedle = sectionForm.toLowerCase();
  const rows = docs
    .filter((d) => {
      const form = String(d.documentForm ?? d.document_form ?? "").toLowerCase();
      const sub = String(d.documentFormSubsection ?? d.document_form_subsection ?? "").toLowerCase();
      const formOk = !form || form.includes(formNeedle) || form === formNeedle;
      const subOk = !sub || sub === needle || sub.includes(needle);
      return formOk && subOk;
    })
    .map((d) => {
      const link = String(d.documentLink ?? d.document_link ?? "").trim();
      const href = link ? resolveUploadFileUrl(link) : "";
      return {
        _id: String(d._id ?? "").trim(),
        productDocumentId: d.productDocumentId ?? d.product_document_id ?? null,
        subsectionKey: String(d.documentFormSubsection ?? d.document_form_subsection ?? subsection).toLowerCase(),
        previewUrl: href,
        originalName: String(d.documentOriginalName ?? d.document_original_name ?? "").trim() || "—",
        storedName: String(d.documentName ?? d.document_name ?? d.urnNo ?? d.urn_no ?? "").trim() || "—",
        streamQuery: streamQueryForRenewDoc(d, ctx, sectionForm),
      };
    });
  return dedupeRows(rows);
}

function isRenewProductPerformanceTestReportDoc(d: RenewDocRecord): boolean {
  const form = String(d.documentForm ?? d.document_form ?? "").trim().toLowerCase();
  const sub = String(d.documentFormSubsection ?? d.document_form_subsection ?? "").trim().toLowerCase();
  if (form && form !== "product_performance") return false;
  if (sub === "test_report_files" || sub === "product_performance") return true;
  if (!form && (sub === "test_report_files" || sub === "product_performance")) return true;
  if (form === "product_performance" && !sub) return true;
  return false;
}

/** Product performance test report files (`test_report_files` + renew alias `product_performance`). */
export function mapRenewProductPerformanceDocRows(
  docs: RenewDocRecord[],
  ctx?: DocumentStreamContext | null
): ReadOnlyUrnDocumentRow[] {
  const rows: RenewPerformanceDocRow[] = docs
    .filter(isRenewProductPerformanceTestReportDoc)
    .map((d) => {
      const link = String(d.documentLink ?? d.document_link ?? "").trim();
      const href = link ? resolveUploadFileUrl(link) : "";
      return {
        productDocumentId: readRenewDocProductDocumentId(d),
        subsectionKey: "test_report_files",
        previewUrl: href,
        originalName: String(d.documentOriginalName ?? d.document_original_name ?? "").trim() || "—",
        storedName: String(d.documentName ?? d.document_name ?? "").trim() || "—",
        streamQuery: streamQueryForRenewDoc(d, ctx, "product_performance"),
      };
    });

  return dedupeUrnDocRowsByStream(rows).map((row) => ({
    previewUrl: row.previewUrl,
    originalName: row.originalName,
    storedName: row.storedName,
    subsectionKey: row.subsectionKey,
    streamQuery: row.streamQuery,
  }));
}

/** Manufacturing supporting documents (multiple subsections). */
export function mapRenewManufacturingDocRows(
  docs: RenewDocRecord[],
  ctx?: DocumentStreamContext | null
): ReadOnlyUrnDocumentRow[] {
  const subs = ["energy_conservation_supporting_documents", "energy_consumption_documents"];
  const merged = subs.flatMap((sub) => mapRenewDocsToRows(docs, "process_manufacturing", sub, ctx));
  if (merged.length > 0) {
    return Array.from(
      new Map(merged.map((row) => [`${row.subsectionKey}|${row.storedName}|${row.previewUrl}`, row] as const)).values()
    );
  }
  return docs
    .filter((d) => {
      const form = String(d.documentForm ?? d.document_form ?? "").toLowerCase();
      return form.includes("process_manufacturing") || form.includes("manufacturing");
    })
    .map((d) => {
      const link = String(d.documentLink ?? d.document_link ?? "").trim();
      const href = link ? resolveUploadFileUrl(link) : "";
      return {
        previewUrl: href,
        originalName: String(d.documentOriginalName ?? d.document_original_name ?? "").trim() || "—",
        storedName: String(d.documentName ?? d.document_name ?? "").trim() || "—",
        streamQuery: streamQueryForRenewDoc(d, ctx, "process_manufacturing"),
      };
    });
}

export function mapRenewWasteManagementDocRows(
  docs: RenewDocRecord[],
  ctx?: DocumentStreamContext | null
): ReadOnlyUrnDocumentRow[] {
  const subs = ["wm_supporting_documents", "supporting_documents"];
  const merged = subs.flatMap((sub) => mapRenewDocsToRows(docs, "process_waste_management", sub, ctx));
  if (merged.length > 0) return merged;
  return docs
    .filter((d) => {
      const form = String(d.documentForm ?? d.document_form ?? "").toLowerCase();
      return form.includes("process_waste") || form.includes("waste_management");
    })
    .map((d) => {
      const link = String(d.documentLink ?? d.document_link ?? "").trim();
      const href = link ? resolveUploadFileUrl(link) : "";
      return {
        previewUrl: href,
        originalName: String(d.documentOriginalName ?? d.document_original_name ?? "").trim() || "—",
        storedName: String(d.documentName ?? d.document_name ?? "").trim() || "—",
        streamQuery: streamQueryForRenewDoc(d, ctx, "process_waste_management"),
      };
    });
}

export function mapRenewInnovationDocRows(
  docs: RenewDocRecord[],
  ctx?: DocumentStreamContext | null
): ReadOnlyUrnDocumentRow[] {
  const fromSub = mapRenewDocsToRows(docs, "process_innovation", "innovation_implementation_documents", ctx);
  if (fromSub.length > 0) return fromSub;
  return docs
    .filter((d) => {
      const form = String(d.documentForm ?? d.document_form ?? "").toLowerCase();
      return form.includes("process_innovation") || form.includes("innovation");
    })
    .map((d) => {
      const link = String(d.documentLink ?? d.document_link ?? "").trim();
      const href = link ? resolveUploadFileUrl(link) : "";
      return {
        previewUrl: href,
        originalName: String(d.documentOriginalName ?? d.document_original_name ?? "").trim() || "—",
        storedName: String(d.documentName ?? d.document_name ?? "").trim() || "—",
        streamQuery: streamQueryForRenewDoc(d, ctx, "process_innovation"),
      };
    });
}
