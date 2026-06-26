import Cookies from 'js-cookie';
import { zipSync } from 'fflate';
import type { DocumentVersionEntry } from '@/services/documentHistory.service';
import { getPublicApiBaseUrl } from '@/lib/apiEnv';
import { BASE_PATH } from '@/lib/publicPath';
import { runWithVendorFormBusy } from '@/lib/vendorFormBusyStore';

export type DownloadVersionZipResult = {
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

export function sanitizeZipSegment(value: string): string {
  return value
    .trim()
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, '_')
    .replace(/\s+/g, ' ')
    .slice(0, 120) || 'file';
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

function uniqueVersionZipEntryPath(versionNo: number, fileName: string, used: Set<string>): string {
  const folder = `v${versionNo}`;
  const baseName = sanitizeZipSegment(fileName) || 'document';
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

function versionHistoryFileName(entry: DocumentVersionEntry): string {
  const label = (entry.originalName || entry.storedName || '').trim();
  if (label) return label;
  const path = (entry.filePath || '').trim();
  if (!path) return 'document';
  const parts = path.replace(/\\/g, '/').split('/').filter(Boolean);
  return parts[parts.length - 1] || 'document';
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

export async function downloadDocumentVersionHistoryAsZip(
  versions: DocumentVersionEntry[],
  resolveFileUrl: (filePath: string) => string,
  zipBaseName: string,
): Promise<DownloadVersionZipResult> {
  return runWithVendorFormBusy(async () => {
  if (typeof window === 'undefined') {
    throw new Error('ZIP download is only available in the browser.');
  }

  const downloadable = versions.filter((entry) => {
    const path = (entry.filePath || '').trim();
    return path && entry.action !== 'deleted';
  });

  if (downloadable.length === 0) {
    throw new Error('No downloadable file versions in this history.');
  }

  const zipEntries: Record<string, Uint8Array> = {};
  const usedPaths = new Set<string>();
  let added = 0;
  let failed = 0;

  for (const entry of downloadable) {
    const path = (entry.filePath || '').trim();
    const previewUrl = resolveFileUrl(path);
    const bytes = await fetchDocumentBytes(previewUrl);
    if (!bytes) {
      failed += 1;
      continue;
    }
    zipEntries[uniqueVersionZipEntryPath(entry.versionNo, versionHistoryFileName(entry), usedPaths)] =
      bytes;
    added += 1;
  }

  if (added === 0) {
    throw new Error('Could not download any file versions. Check your connection and try again.');
  }

  const zipped = zipSync(zipEntries);
  const blob = new Blob([zipped as BlobPart], { type: 'application/zip' });
  triggerBrowserFileDownload(blob, `${sanitizeZipSegment(zipBaseName)}.zip`);

  return { added, failed };
  });
}
