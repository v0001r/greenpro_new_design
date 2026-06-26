import Cookies from 'js-cookie';
import { zipSync } from 'fflate';
import { getPublicApiBaseUrl } from '@/lib/apiEnv';
import { BASE_PATH } from '@/lib/publicPath';
import { runWithVendorFormBusy } from '@/lib/vendorFormBusyStore';
import type { UrnCertificationDocument } from '@/lib/urnCertificationDocuments';
import { sanitizeZipSegment } from '@/lib/downloadDocumentVersionHistoryZip';

export type DownloadUrnDocumentsZipResult = {
  added: number;
  failed: number;
};

function zipAssetProxyUrl(remoteUrl: string): string {
  const path = `${BASE_PATH}/zip-asset-proxy`;
  const u = new URL(path, typeof window !== 'undefined' ? window.location.origin : 'http://localhost');
  u.searchParams.set('url', remoteUrl);
  return u.toString();
}

function shouldProxyZipFetch(previewUrl: string): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const parsed = new URL(previewUrl);
    return parsed.origin !== window.location.origin;
  } catch {
    return false;
  }
}

function getDocumentFetchInit(previewUrl: string, token: string | null): RequestInit {
  if (typeof window === 'undefined') {
    return {
      method: 'GET',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      credentials: 'include',
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(previewUrl);
  } catch {
    return {
      method: 'GET',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      credentials: 'include',
    };
  }

  const host = parsed.hostname.toLowerCase();
  const isPublicObjectHost =
    host.endsWith('.cloudfront.net') ||
    host.endsWith('.amazonaws.com') ||
    host === 's3.amazonaws.com';

  if (isPublicObjectHost) {
    return { method: 'GET', mode: 'cors', credentials: 'omit' };
  }

  if (parsed.origin === window.location.origin) {
    return {
      method: 'GET',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      credentials: 'include',
    };
  }

  try {
    const apiBase = getPublicApiBaseUrl().replace(/\/+$/, '');
    const apiUrl = apiBase.startsWith('http')
      ? new URL(apiBase)
      : new URL(apiBase, window.location.origin);
    if (parsed.origin === apiUrl.origin) {
      return {
        method: 'GET',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        credentials: 'include',
      };
    }
  } catch {
    /* ignore */
  }

  return { method: 'GET', mode: 'cors', credentials: 'omit' };
}

async function fetchDocumentBytes(previewUrl: string): Promise<Uint8Array | null> {
  if (typeof window === 'undefined') return null;
  const url = String(previewUrl || '').trim();
  if (!url) return null;

  const token = Cookies.get('accessToken') ?? null;
  const viaProxy = shouldProxyZipFetch(url);
  const fetchUrl = viaProxy ? zipAssetProxyUrl(url) : url;
  const init: RequestInit = viaProxy
    ? {
        method: 'GET',
        credentials: 'same-origin',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      }
    : getDocumentFetchInit(url, token);

  try {
    const response = await fetch(fetchUrl, init);
    if (!response.ok) return null;
    const bytes = new Uint8Array(await response.arrayBuffer());
    return bytes.byteLength > 0 ? bytes : null;
  } catch {
    return null;
  }
}

function uniqueZipEntryPath(doc: UrnCertificationDocument, used: Set<string>): string {
  const folder = sanitizeZipSegment(doc.sectionLabel);
  const baseName = sanitizeZipSegment(doc.originalName || doc.storedName || 'document');
  let path = `${folder}/${baseName}`;
  let counter = 1;
  while (used.has(path)) {
    const dot = baseName.lastIndexOf('.');
    const stem = dot > 0 ? baseName.slice(0, dot) : baseName;
    const ext = dot > 0 ? baseName.slice(dot) : '';
    path = `${folder}/${stem} (${counter})${ext}`;
    counter += 1;
  }
  used.add(path);
  return path;
}

function triggerBrowserFileDownload(blob: Blob, fileName: string): void {
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = sanitizeZipSegment(fileName) || 'download';
  anchor.rel = 'noopener';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 120_000);
}

export async function downloadUrnDocumentsAsZip(
  documents: UrnCertificationDocument[],
  zipBaseName: string,
): Promise<DownloadUrnDocumentsZipResult> {
  return runWithVendorFormBusy(async () => {
    if (typeof window === 'undefined') {
      throw new Error('ZIP download is only available in the browser.');
    }
    if (documents.length === 0) {
      throw new Error('No documents available to download.');
    }

    const downloadable = documents.filter((doc) => !doc.__pendingUpload && doc.previewUrl.trim());
    if (downloadable.length === 0) {
      throw new Error('No saved documents available to download.');
    }

    const zipEntries: Record<string, Uint8Array> = {};
    const usedPaths = new Set<string>();
    let added = 0;
    let failed = 0;

    for (const doc of downloadable) {
      const bytes = await fetchDocumentBytes(doc.previewUrl);
      if (!bytes) {
        failed += 1;
        continue;
      }
      zipEntries[uniqueZipEntryPath(doc, usedPaths)] = bytes;
      added += 1;
    }

    if (added === 0) {
      throw new Error('Could not download any documents. Check your connection and try again.');
    }

    const zipped = zipSync(zipEntries);
    const blob = new Blob([zipped as BlobPart], { type: 'application/zip' });
    triggerBrowserFileDownload(blob, `${sanitizeZipSegment(zipBaseName)}.zip`);

    return { added, failed };
  });
}
