import { renewSectionStillHasDocument } from '@/lib/renew/renewDocumentDelete';

/**
 * Returns true when the document is still present on the server (delete did not apply).
 * On fetch errors, returns false so a successful section POST is not blocked by stale local state.
 */
export async function verifyRenewSectionDocumentStillPresent(
  fetchSectionDocs: () => Promise<Array<Record<string, unknown>>>,
  documentId: number
): Promise<boolean> {
  try {
    const docs = await fetchSectionDocs();
    return renewSectionStillHasDocument(docs, documentId);
  } catch {
    return false;
  }
}

/**
 * Product performance stores document ids on the section payload rather than a flat doc array.
 */
export async function verifyRenewProductPerformanceDocumentStillPresent(
  fetchSection: () => Promise<Record<string, unknown>>,
  extractDocumentIds: (section: Record<string, unknown>) => number[],
  documentId: number
): Promise<boolean> {
  try {
    const section = await fetchSection();
    return extractDocumentIds(section).includes(documentId);
  } catch {
    return false;
  }
}
