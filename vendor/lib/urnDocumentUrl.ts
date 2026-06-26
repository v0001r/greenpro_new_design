import { getVendorBasePath } from '@/lib/publicPath';

function buildVendorDocumentProxyUrl(resolvedUrl: string, fileName?: string): string {
  const vendorBase = getVendorBasePath();
  const params = new URLSearchParams({ url: resolvedUrl });
  const name = String(fileName ?? '').trim();
  if (name) params.set('filename', name);
  return `${window.location.origin}${vendorBase}/api/document-proxy?${params.toString()}`;
}

/** Same URL rules as Product Design document preview (`apiBaseUrl` + `documentLink`). */
export function resolveUrnDocumentUrl(link: string): string {
  const raw = String(link ?? '').trim();
  if (!raw) return '';
  if (raw.startsWith('http://') || raw.startsWith('https://')) return raw;
  const base = (process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:3000').replace(/\/$/, '');
  return `${base}/${raw.replace(/^\//, '')}`;
}

/**
 * Same-origin URL for downloading a document in the browser (server-side proxy, no CORS).
 */
export function resolveVendorDocumentFetchUrl(link: string): string {
  if (typeof window === 'undefined') {
    return resolveUrnDocumentUrl(link);
  }

  const resolved = resolveUrnDocumentUrl(link);
  if (!resolved) return '';

  return buildVendorDocumentProxyUrl(resolved);
}

/** Same-origin download URL (document-proxy with CDN → API fallback) for a stored file link. */
export function buildVendorDocumentDownloadUrl(link: string, fileName?: string): string {
  const resolved = resolveUrnDocumentUrl(link);
  if (!resolved) return '';

  if (typeof window === 'undefined') {
    return resolved;
  }

  return buildVendorDocumentProxyUrl(resolved, fileName);
}

/**
 * Opens a URL in a new tab without `window.open()`, which Chrome and others often block as a “pop-up”
 * even when triggered from a click. This follows the same pattern as a normal link (`target="_blank"`).
 */
export function openInNewTab(url: string): void {
  const u = String(url || '').trim();
  if (!u) return;
  const a = document.createElement('a');
  a.href = u;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  document.body.appendChild(a);
  a.click();
  a.remove();
}

/** Inline view URL (no Content-Disposition attachment) for PDFs/images in a new tab. */
export function buildVendorDocumentViewUrl(link: string): string {
  const resolved = resolveUrnDocumentUrl(link);
  if (!resolved) return '';

  if (typeof window === 'undefined') {
    return resolved;
  }

  return buildVendorDocumentProxyUrl(resolved);
}

function readVendorAccessToken(): string | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.match(/(?:^|;\s*)accessToken=([^;]*)/);
  const token = match?.[1] ? decodeURIComponent(match[1]).trim() : '';
  return token || null;
}

function triggerBrowserFileDownload(blob: Blob, fileName: string): void {
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = fileName;
  anchor.rel = 'noopener';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 120_000);
}

/** Download a stored upload through the same-origin proxy (CDN + API paths). */
export async function triggerDownloadFromUrl(url: string, suggestedFileName: string): Promise<void> {
  if (typeof window === 'undefined') {
    throw new Error('Download is only available in the browser.');
  }

  const name = String(suggestedFileName || 'download').trim() || 'download';
  const downloadUrl = buildVendorDocumentDownloadUrl(url, name);
  if (!downloadUrl) {
    throw new Error('Missing file URL.');
  }

  const token = readVendorAccessToken();
  const response = await fetch(downloadUrl, {
    method: 'GET',
    credentials: 'same-origin',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

  if (!response.ok) {
    throw new Error(`Download failed (${response.status})`);
  }

  const blob = await response.blob();
  if (!blob.size) {
    throw new Error('Downloaded file is empty.');
  }

  triggerBrowserFileDownload(blob, name);
}

export function isPdfFileName(fileName: string): boolean {
  return String(fileName || '')
    .toLowerCase()
    .endsWith('.pdf');
}

export function isPreviewableImageFileName(fileName: string): boolean {
  return /\.(png|jpe?g|gif|webp)$/i.test(String(fileName || ''));
}
