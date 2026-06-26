import axios, { isAxiosError } from 'axios';
import api from '@/utils/api';
import type { DocumentStreamQuery } from '@/lib/documentStream';

export type DocumentVersionAction = 'added' | 'replaced' | 'deleted';

export type DocumentVersionEntry = {
  versionNo: number;
  action: DocumentVersionAction;
  createdAt: string;
  createdBy: string;
  originalName?: string;
  storedName?: string;
  filePath?: string | null;
};

export type DocumentStreamMetadata = {
  latestVersionNo: number;
  isDeleted?: boolean;
  urnNo?: string;
  sectionKey?: string;
  slotKey?: string;
};

export type DocumentHistoryData = {
  stream: DocumentStreamMetadata;
  versions: DocumentVersionEntry[];
};

/** Vendor-deleted documents and delete audit rows are hidden from history UI. */
export function filterVisibleDocumentHistoryVersions(
  versions: DocumentVersionEntry[],
  streamIsDeleted?: boolean,
): DocumentVersionEntry[] {
  if (streamIsDeleted) return [];
  return versions.filter((entry) => {
    if (entry.action === 'deleted') return false;
    return Boolean((entry.filePath || '').trim());
  });
}

function queryParamsFromStreamQuery(query: DocumentStreamQuery): Record<string, string> {
  const params: Record<string, string> = {
    urnNo: query.urnNo,
    sectionKey: query.sectionKey,
    slotKey: query.slotKey,
    processType: query.processType ?? 'initial',
  };
  if (query.subsectionKey?.trim()) params.subsectionKey = query.subsectionKey.trim();
  if (query.renewalCycleId?.trim()) params.renewalCycleId = query.renewalCycleId.trim();
  return params;
}

function unwrapData<T>(payload: unknown): T | null {
  if (!payload || typeof payload !== 'object') return null;
  const root = payload as { data?: T; success?: boolean };
  if (root.data !== undefined) return root.data as T;
  return payload as T;
}

function isNotFoundError(error: unknown): boolean {
  return isAxiosError(error) && error.response?.status === 404;
}

function logDocumentHistoryError(endpoint: string, error: unknown): void {
  if (isNotFoundError(error)) return;
  if (process.env.NODE_ENV === 'development') {
    console.warn(`[documentHistory] ${endpoint} failed`, error);
  }
}

export async function getDocumentHistory(params: DocumentStreamQuery): Promise<DocumentHistoryData | null> {
  try {
    const res = await api.get('/documents/history', { params: queryParamsFromStreamQuery(params) });
    return unwrapData<DocumentHistoryData>(res.data);
  } catch (error) {
    if (isNotFoundError(error)) return null;
    logDocumentHistoryError('GET /documents/history', error);
    return null;
  }
}

export async function getLatestDocumentMetadata(
  params: DocumentStreamQuery,
): Promise<DocumentStreamMetadata | null> {
  try {
    const res = await api.get('/documents/latest-metadata', {
      params: queryParamsFromStreamQuery(params),
    });
    const data = unwrapData<{ stream?: DocumentStreamMetadata } | DocumentStreamMetadata>(res.data);
    if (!data) return null;
    if ('stream' in data && data.stream) return data.stream;
    return data as DocumentStreamMetadata;
  } catch (error) {
    if (isNotFoundError(error)) return null;
    logDocumentHistoryError('GET /documents/latest-metadata', error);
    return null;
  }
}

/** @internal for tests */
export function __testOnly_isAxios404(error: unknown): boolean {
  return axios.isAxiosError(error) && error.response?.status === 404;
}
