import type { DocumentStreamContext, DocumentStreamQuery } from "@/lib/documentStream";
import { buildStreamQueryForCertificationDoc } from "@/lib/documentStream";
import type { ReadOnlyUrnDocumentRow } from "@/components/products/uncertified/urn-process-blocks";
import { resolveMediaUrl } from "@/lib/resolveMediaUrl";
import type { UrnDocumentRecordLike } from "@/lib/processManufacturingAggregate";

function parseOptionalNumber(v: unknown): number | null {
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

export function compareManufacturingProcessDocsNewestFirst(
  a: UrnDocumentRecordLike,
  b: UrnDocumentRecordLike
): number {
  const rec = (d: UrnDocumentRecordLike) => d as Record<string, unknown>;
  const sortMs = (d: UrnDocumentRecordLike) => {
    const r = rec(d);
    for (const c of [d.updatedDate, d.createdDate, r.updated_date, r.created_date]) {
      if (c == null || c === "") continue;
      const t = new Date(String(c)).getTime();
      if (Number.isFinite(t) && t > 0) return t;
    }
    const id = Number(d.productDocumentId ?? r.product_document_id ?? 0);
    return Number.isFinite(id) ? id : 0;
  };
  const tb = sortMs(b);
  const ta = sortMs(a);
  if (tb !== ta) return tb - ta;
  const idb = Number(rec(b).product_document_id ?? b.productDocumentId ?? 0);
  const ida = Number(rec(a).product_document_id ?? a.productDocumentId ?? 0);
  return idb - ida;
}

function readCertificationDocProductId(
  value: string | number | null | undefined
): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value.trim());
    return Number.isFinite(parsed) ? parsed : undefined;
  }
  return undefined;
}

function streamQueryForUrnDoc(
  d: UrnDocumentRecordLike,
  ctx: DocumentStreamContext | null | undefined,
  sectionForm: string,
  options?: { subsectionOverride?: string },
): DocumentStreamQuery | undefined {
  if (!ctx?.urnNo) return undefined;
  const row = d as Record<string, unknown>;
  return (
    buildStreamQueryForCertificationDoc(
      {
        productDocumentId: readCertificationDocProductId(
          row.productDocumentId as string | number | null | undefined
        ),
        product_document_id: readCertificationDocProductId(
          row.product_document_id as string | number | null | undefined
        ),
        documentForm: row.documentForm as string | undefined,
        document_form: row.document_form as string | undefined,
        documentFormSubsection: row.documentFormSubsection as string | undefined,
        document_form_subsection: row.document_form_subsection as string | undefined,
        documentTag: row.documentTag as string | null | undefined,
        document_tag: row.document_tag as string | null | undefined,
      },
      ctx,
      {
        sectionKey: sectionForm,
        subsectionOverride: options?.subsectionOverride,
      }
    ) ?? undefined
  );
}

/** Manufacturing tab — matches uncertified UrnProcessDetail supporting docs table. */
export function mapManufacturingSupportingDocRowsSorted(
  docs: UrnDocumentRecordLike[],
  ctx?: DocumentStreamContext | null
): ReadOnlyUrnDocumentRow[] {
  const subs = new Set(["energy_conservation_supporting_documents", "energy_consumption_documents"]);
  const rows = docs
    .filter(
      (d) =>
        subs.has((d.documentFormSubsection || "").toLowerCase()) &&
        (!(d.documentForm || "").trim() || (d.documentForm || "").toLowerCase() === "process_manufacturing")
    )
    .map((d) => {
      const subsection = (d.documentFormSubsection || "").toLowerCase();
      const link = (d.documentLink || "").trim();
      const href = link ? resolveMediaUrl(link) : "";
      return {
        _id: (d._id || "").trim(),
        productDocumentId: d.productDocumentId ?? null,
        subsectionKey: subsection,
        previewUrl: href,
        originalName: d.documentOriginalName?.trim() || "—",
        storedName: (d.documentName || d.urnNo || "—").trim(),
        streamQuery: streamQueryForUrnDoc(d, ctx, "process_manufacturing"),
      };
    });

  const deduped = Array.from(
    new Map(
      rows.map((row) => {
        const key = [
          row._id,
          String(row.productDocumentId ?? ""),
          row.subsectionKey,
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

/** Waste Management tab — matches uncertified Quick View / tab coverage. */
export function mapWasteManagementSupportingDocRows(
  docs: UrnDocumentRecordLike[],
  ctx?: DocumentStreamContext | null
): ReadOnlyUrnDocumentRow[] {
  const isWasteManagementSupporting = (d: UrnDocumentRecordLike): boolean => {
    const form = (d.documentForm || "").trim().toLowerCase();
    const sub = (d.documentFormSubsection || "").trim().toLowerCase();

    if (form && form !== "process_waste_management") return false;
    if (sub === "wm_supporting_documents" || sub === "wm_supporting_document") return true;
    if (form === "process_waste_management") {
      if (!sub) return true;
      if (sub === "supporting_documents") return true;
    }
    if (!form && (sub === "wm_supporting_documents" || sub === "wm_supporting_document")) return true;
    return false;
  };

  const rows = docs
    .filter(isWasteManagementSupporting)
    .map((d) => {
      const link = (d.documentLink || "").trim();
      const href = link ? resolveMediaUrl(link) : "";
      const rec = d as Record<string, unknown>;
      return {
        _id: (d._id || "").trim(),
        productDocumentId: d.productDocumentId ?? parseOptionalNumber(rec.product_document_id),
        subsectionKey: (d.documentFormSubsection || "wm_supporting_documents").toLowerCase(),
        previewUrl: href,
        originalName: d.documentOriginalName?.trim() || "—",
        storedName: (d.documentName || d.urnNo || "—").trim(),
        streamQuery: streamQueryForUrnDoc(d, ctx, "process_waste_management", {
          subsectionOverride: (d.documentFormSubsection || "wm_supporting_documents").toLowerCase(),
        }),
      };
    });

  const deduped = Array.from(
    new Map(
      rows.map((row) => {
        const key = [
          row._id,
          String(row.productDocumentId ?? ""),
          row.subsectionKey,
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
