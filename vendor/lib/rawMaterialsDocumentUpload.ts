import type { DropzoneAccept } from '@/components/ui/Dropzone';
import {
  STANDARD_DOCUMENT_DROPZONE_ACCEPT,
  STANDARD_DOCUMENT_UPLOAD_HINT,
  STANDARD_DOCUMENT_USER_MESSAGE,
} from './standardDocumentUpload';
import {
  filterMpWmSupportingDocFiles,
  isMpWmSupportingDocAllowed,
} from './mpWmSupportingDocumentUpload';

export const RAW_MATERIALS_UPLOAD_HINT = STANDARD_DOCUMENT_UPLOAD_HINT;

export const RAW_MATERIALS_DOC_USER_MESSAGE = STANDARD_DOCUMENT_USER_MESSAGE;

export const RAW_MATERIALS_DOC_ACCEPT: DropzoneAccept = STANDARD_DOCUMENT_DROPZONE_ACCEPT;

/** Max supporting documents per raw-materials step (matches URN details dropzone cap). */
export const RAW_MATERIALS_MAX_SUPPORTING_FILES = 20;

export function isRawMaterialsDocumentAllowed(file: File): boolean {
  return isMpWmSupportingDocAllowed(file);
}

export function filterRawMaterialsDocuments(files: File[]): {
  allowed: File[];
  rejected: File[];
} {
  return filterMpWmSupportingDocFiles(files);
}

function supportingFileKey(file: File): string {
  return (file.name || '').trim().toLowerCase();
}

/** Append newly picked files without replacing prior selections (deduped by file name). */
export function appendUniqueSupportingFiles(prev: File[], incoming: File[]): File[] {
  if (incoming.length === 0) return prev;
  const seen = new Set(prev.map(supportingFileKey));
  const merged = [...prev];
  for (const file of incoming) {
    const key = supportingFileKey(file);
    if (!key || seen.has(key)) continue;
    merged.push(file);
    seen.add(key);
  }
  return merged;
}

function rawMaterialsDocumentDisplayName(doc: Record<string, unknown>): string {
  return String(
    doc.documentOriginalName ?? doc.originalName ?? doc.name ?? doc.documentName ?? '',
  )
    .trim()
    .toLowerCase();
}

/** Supporting-document rows for a raw-materials step (vendor upload table filter). */
export function rawMaterialsSupportingDocsFromUrn(
  urnData: unknown,
  documentsKey: string,
): Record<string, unknown>[] {
  const docs = (urnData as Record<string, unknown> | null)?.[documentsKey];
  if (!Array.isArray(docs)) return [];
  return docs.filter((doc) => {
    if (!doc || typeof doc !== 'object') return false;
    const subsection = String((doc as Record<string, unknown>).documentFormSubsection ?? '')
      .trim()
      .toLowerCase();
    return !subsection || subsection === 'supporting_documents';
  }) as Record<string, unknown>[];
}

/** Skip files already persisted so repeat saves do not re-post the same document. */
export function filterNewRawMaterialsSupportingFiles(
  files: File[],
  existingDocs: ReadonlyArray<Record<string, unknown>>,
): File[] {
  const existingNames = new Set(
    existingDocs.map((doc) => rawMaterialsDocumentDisplayName(doc)).filter(Boolean),
  );
  return files.filter((file) => !existingNames.has((file.name || '').trim().toLowerCase()));
}

/**
 * When GET lags behind multi-file POSTs, keep optimistic rows so the upload table matches
 * what the vendor just saved.
 */
export function mergeRawMaterialsSupportingDocsAfterUpload(
  refreshedItem: Record<string, unknown>,
  documentsKey: string,
  previousUrnData: unknown,
  uploadedFiles: File[],
): Record<string, unknown> {
  if (uploadedFiles.length === 0) return refreshedItem;

  const prevDocs = rawMaterialsSupportingDocsFromUrn(previousUrnData, documentsKey);
  const refreshedDocs = rawMaterialsSupportingDocsFromUrn(refreshedItem, documentsKey);
  if (refreshedDocs.length >= prevDocs.length + uploadedFiles.length) {
    return refreshedItem;
  }

  const mergedDocs = [...refreshedDocs];
  const existingNames = new Set(
    mergedDocs.map((doc) => rawMaterialsDocumentDisplayName(doc)).filter(Boolean),
  );
  const urnNo = String(refreshedItem.urnNo ?? (previousUrnData as Record<string, unknown>)?.urnNo ?? '');

  for (const file of uploadedFiles) {
    const lowerName = (file.name || '').trim().toLowerCase();
    if (!lowerName || existingNames.has(lowerName)) continue;
    mergedDocs.push({
      documentOriginalName: file.name,
      urnNo,
      documentFormSubsection: 'supporting_documents',
    });
    existingNames.add(lowerName);
  }

  return { ...refreshedItem, [documentsKey]: mergedDocs };
}

export function isRawMaterialsDocumentFileTypeApiError(error: unknown): boolean {
  const responseData = (error as { response?: { data?: unknown } })?.response?.data;
  const joined = [
    typeof responseData === 'object' && responseData !== null && 'message' in responseData
      ? String((responseData as { message?: unknown }).message ?? '')
      : '',
    typeof responseData === 'string' ? responseData : '',
    typeof (error as { message?: unknown })?.message === 'string'
      ? String((error as { message?: unknown }).message)
      : '',
    typeof responseData === 'object' && responseData !== null ? JSON.stringify(responseData) : '',
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  return (
    joined.includes('invalid file type') ||
    joined.includes('only pdf') ||
    joined.includes('only excel') ||
    joined.includes('.xls') ||
    joined.includes('.xlsx') ||
    joined.includes('file type')
  );
}
