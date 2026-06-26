import { collectExistingDocumentIds } from '@/services/renew/renewProcessSections.service';

export function getRenewDocumentId(doc: Record<string, unknown>): number | null {
  const id = Number(doc.productDocumentId ?? doc.product_document_id ?? doc.documentId);
  return Number.isFinite(id) && id > 0 ? id : null;
}

/** `null` = not initialized yet (show raw docs). `[]` = keep none. */
export function filterRenewVisibleDocuments(
  docs: Array<Record<string, unknown>>,
  keepDocumentIds: number[] | null
): Array<Record<string, unknown>> {
  if (keepDocumentIds === null) return docs;
  if (keepDocumentIds.length === 0) return [];
  const keep = new Set(keepDocumentIds);
  return docs.filter((doc) => {
    const id = getRenewDocumentId(doc);
    return id != null && keep.has(id);
  });
}

export function collectRenewKeepDocumentIdsAfterDelete(
  docs: Array<Record<string, unknown>>,
  deletedDocumentId: number
): number[] {
  return collectExistingDocumentIds(
    docs.filter((doc) => getRenewDocumentId(doc) !== deletedDocumentId)
  );
}
