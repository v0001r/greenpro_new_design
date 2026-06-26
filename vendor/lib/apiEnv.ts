import { BASE_PATH } from '@/lib/publicPath';

/** Nest/API — always port 3000 in local dev (vendor UI may run on 3001). */
export const LOCAL_DEV_BACKEND_ORIGIN = 'http://localhost:3000';

function isAbsoluteHttpUrl(value: string): boolean {
  return value.startsWith('http://') || value.startsWith('https://');
}

function normalizeApiOrigin(raw: string): string {
  return raw.trim().replace(/\/+$/, '').replace(/\/api$/i, '');
}

/**
 * Renew + root-mounted Nest routes (`/renew/*`, `/auth/*`). Never the Next UI port.
 * In local dev always `http://localhost:3000` even when vendor UI runs on :3001.
 */
export function getBackendApiOrigin(): string {
  if (process.env.NODE_ENV === 'development') {
    return LOCAL_DEV_BACKEND_ORIGIN;
  }

  if (typeof window !== 'undefined') {
    const { hostname, port } = window.location;
    if (hostname === 'localhost' && port && port !== '3000') {
      return LOCAL_DEV_BACKEND_ORIGIN;
    }
  }

  const raw =
    process.env.NEXT_PUBLIC_BACKEND_ORIGIN ||
    process.env.BACKEND_PROXY_TARGET ||
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    'https://gp-backend-siab.onrender.com';

  return normalizeApiOrigin(raw);
}

/** Same origin as quick-view / renew details — `NEXT_PUBLIC_API_URL` without `/api`. */
export function getRenewApiOrigin(): string {
  if (process.env.NODE_ENV === 'development') {
    return LOCAL_DEV_BACKEND_ORIGIN;
  }
  const raw =
    process.env.NEXT_PUBLIC_API_URL ||
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    process.env.NEXT_PUBLIC_BACKEND_ORIGIN ||
    '';
  const normalized = normalizeApiOrigin(raw);
  return normalized || LOCAL_DEV_BACKEND_ORIGIN;
}

/**
 * Base URL for API calls (`/api/*` routes). In local dev always `http://localhost:3000`.
 */
export function getPublicApiBaseUrl(): string {
  if (process.env.NODE_ENV === 'development') {
    return LOCAL_DEV_BACKEND_ORIGIN;
  }

  const raw =
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    'https://gp-backend-siab.onrender.com';
  let trimmed = raw.trim().replace(/\/+$/, '');
  if (isAbsoluteHttpUrl(trimmed)) {
    return trimmed;
  }
  if (trimmed.startsWith(`${BASE_PATH}/`) || trimmed === BASE_PATH) {
    return trimmed;
  }
  if (trimmed.startsWith('/')) {
    return `${BASE_PATH}${trimmed}`;
  }
  return trimmed;
}
