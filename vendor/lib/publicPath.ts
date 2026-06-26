/** Set from `next.config.mjs` via `env.NEXT_PUBLIC_BASE_PATH` (fallback for typecheck/tools). */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "/vendor";

export function getVendorBasePath(): string {
  const raw = process.env.NEXT_PUBLIC_BASE_PATH ?? BASE_PATH;
  if (!raw || raw === "/") return "";
  return raw.replace(/\/+$/, "");
}

/**
 * Full browser path including basePath (use with `window.location`, `<a href>`, middleware URLs).
 * Example: `vendorPath('/dashboard')` → `/vendor/dashboard`.
 */
export function vendorPath(rel: string): string {
  const r = rel.startsWith("/") ? rel : `/${rel}`;
  const b = getVendorBasePath();
  if (!b) return r;
  if (r === b || r.startsWith(`${b}/`)) return r;
  return `${b}${r}`;
}

/**
 * In-app route for Next.js `Link` / `router.push` when `basePath` is `/vendor`.
 * Pass `/dashboard/...` — Next adds `/vendor` once. Strips duplicate `/vendor` if present.
 */
export function vendorRoute(rel: string): string {
  return stripVendorBasePath(rel.startsWith("/") ? rel : `/${rel}`);
}

/** Alias of `vendorRoute` — matches admin `nextAdminRoute` naming. */
export const nextVendorRoute = vendorRoute;

/** Strip configured basePath from a browser pathname for route matching. */
export function stripVendorBasePath(pathname: string): string {
  const b = getVendorBasePath();
  if (!b) return pathname || "/";
  if (pathname === b || pathname === `${b}/`) return "/";
  if (pathname.startsWith(`${b}/`)) {
    return pathname.slice(b.length) || "/";
  }
  return pathname || "/";
}

/** URLs for files under `public/` when the app uses a Next.js `basePath`. */
export function publicPath(path: string): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return vendorPath(normalized);
}
