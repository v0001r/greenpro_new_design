import { documentService, type DocumentSectionKey } from '@/services/document.service';
import { getRenewDocumentId } from '@/lib/renew/renewDocumentKeepList';

function assertDocumentMutationSuccess(response: unknown, fallbackMessage: string): void {
  if (!response || typeof response !== 'object') return;
  const root = response as Record<string, unknown>;
  if (root.success === false) {
    throw new Error(String(root.message ?? fallbackMessage));
  }
}

export function resolveRenewDocumentDeleteSectionKeys(
  sectionKey: DocumentSectionKey,
  doc: Record<string, unknown>
): string[] {
  const keys = new Set<string>();
  const fromDoc = String(doc.documentForm ?? doc.document_form ?? '').trim();
  if (fromDoc) keys.add(fromDoc);
  keys.add(sectionKey);
  return [...keys];
}

export function renewSectionStillHasDocument(
  docs: Array<Record<string, unknown>>,
  documentId: number
): boolean {
  return docs.some((doc) => getRenewDocumentId(doc) === documentId);
}

/** Renew uploads: DELETE /documents with processType=renewal + renewalCycleId. */
export async function deleteRenewScopedDocument(opts: {
  documentId: number;
  urnNo: string;
  renewalCycleId: string;
  sectionKeys: string[];
}): Promise<void> {
  const cycle = opts.renewalCycleId.trim();
  if (!cycle) {
    throw new Error('Renewal cycle is not loaded. Refresh the page and try again.');
  }

  let lastError: unknown = null;
  for (const sectionKey of opts.sectionKeys) {
    try {
      const response = await documentService.deleteRenewDocument(
        opts.documentId,
        opts.urnNo,
        sectionKey,
        cycle
      );
      assertDocumentMutationSuccess(response, 'Failed to delete document');
      return;
    } catch (error) {
      lastError = error;
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error('Failed to delete document');
}
