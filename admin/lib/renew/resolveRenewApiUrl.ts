import { resolveClientApiUrl } from "@/lib/api";

const RENEW_PAGE_PATH_RE = /\/dashboard\/products\/renew\/urn\//i;

/** Reject mistaken use of Next.js page routes as API URLs. */
export function assertRenewApiPath(path: string): void {
  if (RENEW_PAGE_PATH_RE.test(path)) {
    throw new Error(
      `Invalid renew API path (looks like a Next page route): ${path}. Use /renew/admin/quick-view/{urnNo} instead.`
    );
  }
}

/**
 * Renew routes on API root (`/renew/*`). Uses same resolution as other admin API calls
 * (direct Nest origin from env, or same-origin proxy) — not a separate URL builder.
 */
export function resolveRenewApiUrl(path: string): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  const pathOnly = normalized.split("?")[0] ?? normalized;
  assertRenewApiPath(pathOnly);
  if (!pathOnly.startsWith("/renew/")) {
    throw new Error(`resolveRenewApiUrl: expected path under /renew/, got ${normalized}`);
  }
  return resolveClientApiUrl(pathOnly);
}

export function resolveRenewApiUrlWithQuery(
  path: string,
  query?: Record<string, string | number | null | undefined>
): string {
  const base = resolveRenewApiUrl(path);
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value == null || value === "") continue;
    params.set(key, String(value));
  }
  const qs = params.toString();
  if (!qs) return base;
  return `${base}${base.includes("?") ? "&" : "?"}${qs}`;
}
