import { getRenewApiOrigin } from '@/lib/apiEnv';

/**
 * Renew routes are mounted on the Nest root (e.g. `GET /renew/details/:urnNo`),
 * not under `/api`. Always resolve to the API host (port 3000 in dev), never the Next UI port.
 */
export function resolveRenewApiUrl(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  if (!normalized.startsWith('/renew/')) {
    throw new Error(`resolveRenewApiUrl: expected path under /renew/, got ${normalized}`);
  }
  const API_BASE = getRenewApiOrigin().replace(/\/$/, '');
  return `${API_BASE}${normalized}`;
}
