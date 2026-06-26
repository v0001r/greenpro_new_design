import type { NextRequest } from 'next/server';
import { getBackendApiOrigin } from '@/lib/apiEnv';

/** Server-side routes: prefer explicit proxy target, then shared API origin. */
export function getBackendOrigin(): string {
  const raw =
    process.env.BACKEND_PROXY_TARGET ||
    process.env.NEXT_PUBLIC_BACKEND_ORIGIN ||
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    getBackendApiOrigin();
  const trimmed = String(raw || '').trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  return trimmed.replace(/\/api$/i, '');
}

export function isAllowedCdnHost(hostname: string): boolean {
  const h = hostname.toLowerCase();
  return h.endsWith('.cloudfront.net') || h.endsWith('.amazonaws.com') || h === 's3.amazonaws.com';
}

function isBlockedHost(hostname: string): boolean {
  const h = hostname.toLowerCase();
  if (h === 'localhost' || h === '127.0.0.1' || h === '0.0.0.0' || h === '::1') return true;
  if (h.endsWith('.local')) return true;
  if (h === '169.254.169.254') return true;
  return false;
}

export function pathLooksLikeUpload(pathname: string): boolean {
  return /\/uploads\//i.test(pathname);
}

export type ProxyFetchAttempt = { target: string; forwardAuth: boolean };

/** Map stored CDN/API upload refs to server-side fetch targets (SSRF-safe). */
export function resolveVendorDocumentProxyAttempts(inputUrl: string): ProxyFetchAttempt[] | null {
  const raw = inputUrl.trim();
  if (!raw) return null;

  const backendOrigin = getBackendOrigin();
  if (!backendOrigin) return null;

  if (/^https?:\/\//i.test(raw)) {
    try {
      const parsed = new URL(raw);
      if (!['http:', 'https:'].includes(parsed.protocol)) return null;
      if (isBlockedHost(parsed.hostname)) return null;
      if (!pathLooksLikeUpload(parsed.pathname)) return null;

      try {
        const bo = new URL(backendOrigin);
        if (parsed.origin === bo.origin) {
          return [{ target: parsed.toString(), forwardAuth: true }];
        }
      } catch {
        return null;
      }

      if (isAllowedCdnHost(parsed.hostname)) {
        return [
          { target: parsed.toString(), forwardAuth: false },
          {
            target: `${backendOrigin}${parsed.pathname}${parsed.search}`,
            forwardAuth: true,
          },
        ];
      }

      return null;
    } catch {
      return null;
    }
  }

  const path = raw.startsWith('/') ? raw : `/${raw}`;
  if (!path.startsWith('/uploads/')) return null;
  return [{ target: `${backendOrigin}${path}`, forwardAuth: true }];
}

/** @deprecated Prefer resolveVendorDocumentProxyAttempts for multi-source fetch. */
export function resolveVendorDocumentProxyTarget(inputUrl: string): ProxyFetchAttempt | null {
  const attempts = resolveVendorDocumentProxyAttempts(inputUrl);
  return attempts?.[0] ?? null;
}

/** Forward Bearer token from header or vendor `accessToken` cookie for protected uploads. */
export function buildVendorProxyAuthHeaders(req: NextRequest, forwardAuth: boolean): HeadersInit {
  if (!forwardAuth) return {};
  const auth = req.headers.get('authorization');
  if (auth) return { Authorization: auth };
  const token = req.cookies.get('accessToken')?.value?.trim();
  if (token) return { Authorization: `Bearer ${token}` };
  return {};
}

const RETRYABLE_UPSTREAM_STATUSES = new Set([403, 404]);

/** Try CDN direct first, then authenticated backend when earlier attempts fail. */
export async function fetchVendorDocumentUpstream(
  req: NextRequest,
  attempts: ProxyFetchAttempt[]
): Promise<Response> {
  let lastStatus = 502;

  for (const attempt of attempts) {
    try {
      const res = await fetch(attempt.target, {
        method: 'GET',
        headers: buildVendorProxyAuthHeaders(req, attempt.forwardAuth),
        cache: 'no-store',
      });
      if (res.ok) return res;
      lastStatus = res.status;
      if (!RETRYABLE_UPSTREAM_STATUSES.has(res.status)) break;
    } catch {
      continue;
    }
  }

  return new Response(JSON.stringify({ message: 'Failed to fetch file' }), {
    status: lastStatus >= 500 ? 502 : lastStatus,
    headers: { 'Content-Type': 'application/json' },
  });
}
