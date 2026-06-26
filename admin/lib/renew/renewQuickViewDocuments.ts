import {
  isCertificationSubsectionSlotSection,
  isSubsectionTagSlotSection,
  type DocumentStreamContext,
  type DocumentStreamQuery,
} from "@/lib/documentStream";
import type { ReadOnlyUrnAllDocumentsRow } from "@/components/products/uncertified/urn-process-blocks";
import { pickRenewPaymentFromPayments } from "@/lib/renew/payments";
import {
  buildPaymentFileInputs,
  collectUrnCertificationDocuments,
  filterCertificationDocumentsForAdminQuickView,
  sortCertificationDocumentsForQuickView,
  type UrnCertificationDocument,
} from "@/lib/urnCertificationDocuments";

function isDeletedDoc(doc: Record<string, unknown>): boolean {
  return doc.isDeleted === true || doc.is_deleted === true;
}

function streamDedupeKey(q: DocumentStreamQuery): string {
  return [
    q.urnNo,
    q.processType ?? "initial",
    q.renewalCycleId ?? "",
    q.sectionKey,
    q.subsectionKey ?? "",
    q.slotKey,
  ].join("|");
}

function shouldDedupeRenewQuickViewDoc(doc: UrnCertificationDocument): boolean {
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

function dedupeRenewQuickViewDocs(docs: UrnCertificationDocument[]): UrnCertificationDocument[] {
  const latestByStream = new Map<string, UrnCertificationDocument>();
  const withoutDedupe: UrnCertificationDocument[] = [];

  for (const doc of docs) {
    if (!shouldDedupeRenewQuickViewDoc(doc)) {
      withoutDedupe.push(doc);
      continue;
    }
    const key = streamDedupeKey(doc.streamQuery!);
    const prev = latestByStream.get(key);
    latestByStream.set(key, prev ? preferNewerCertificationDoc(prev, doc) : doc);
  }

  return [...withoutDedupe, ...latestByStream.values()];
}

/** Latest file per version stream + cycle-scoped renew payment uploads for Quick View. */
export function buildRenewQuickViewDocumentRows(
  productDocs: unknown[],
  payments: unknown[] | null | undefined,
  streamCtx: DocumentStreamContext | null,
  renewalCycleId?: string | null,
  urnStatus?: number | null,
): ReadOnlyUrnAllDocumentsRow[] {
  const activeDocs = (Array.isArray(productDocs) ? productDocs : []).filter(
    (entry): entry is Record<string, unknown> =>
      Boolean(entry && typeof entry === "object" && !isDeletedDoc(entry as Record<string, unknown>))
  );

  const renewPayment = pickRenewPaymentFromPayments(payments, renewalCycleId);
  const paymentFiles = buildPaymentFileInputs(renewPayment ? [renewPayment] : []);

  const streamContext: DocumentStreamContext | null = streamCtx?.urnNo
    ? {
        urnNo: streamCtx.urnNo,
        processType: "renewal",
        renewalCycleId: streamCtx.renewalCycleId ?? renewalCycleId ?? undefined,
      }
    : null;

  const docs = dedupeRenewQuickViewDocs(
    sortCertificationDocumentsForQuickView(
      filterCertificationDocumentsForAdminQuickView(
        collectUrnCertificationDocuments(
          [{ all_urn_product_documents: activeDocs }],
          paymentFiles,
          undefined,
          streamContext
        ),
        urnStatus,
      ),
    ),
  );

  return docs
    .sort((a, b) => {
      const section = a.sectionLabel.localeCompare(b.sectionLabel);
      if (section !== 0) return section;
      const sub = a.subsectionLabel.localeCompare(b.subsectionLabel);
      if (sub !== 0) return sub;
      return a.originalName.localeCompare(b.originalName);
    })
    .map((doc) => ({
      sectionLabel: doc.sectionLabel,
      subsectionLabel: doc.subsectionLabel,
      eoiNo: doc.eoiNo,
      previewUrl: doc.previewUrl,
      originalName: doc.originalName,
      storedName: doc.storedName,
      streamQuery: doc.streamQuery ?? null,
    }));
}
