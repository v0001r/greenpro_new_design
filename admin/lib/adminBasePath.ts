import { BASE_PATH } from "@/lib/publicPath";

/**
 * Mirrors `basePath` in next.config.ts, exposed via `env` for client bundles.
 * Used anywhere we need a literal path (window.location, document.cookie Path=, etc.).
 */
export function getAdminBasePath(): string {
  const raw = process.env.NEXT_PUBLIC_ADMIN_BASE_PATH ?? BASE_PATH;
  if (!raw || raw === "/") return "";
  return raw.replace(/\/+$/, "");
}

/**
 * Full browser URL path including basePath — for `window.location`, cookies, external links.
 * Do **not** use with Next.js `<Link href>` or `useRouter().push` (basePath is added twice).
 */
export function adminPath(rel: string): string {
  const r = rel.startsWith("/") ? rel : `/${rel}`;
  const b = getAdminBasePath();
  if (!b) return r;
  if (r === b || r.startsWith(`${b}/`)) return r;
  return `${b}${r}`;
}

/**
 * In-app route for Next.js `Link` / `router.push` when `basePath` is `/admin`.
 * Pass `/dashboard/...` — Next adds `/admin` once. Strips duplicate `/admin` if present.
 */
export function nextAdminRoute(rel: string): string {
  const r = rel.startsWith("/") ? rel : `/${rel}`;
  const b = getAdminBasePath();
  if (!b) return r;
  if (r === b) return "/";
  if (r.startsWith(`${b}/`)) return r.slice(b.length) || "/";
  return r;
}

/** `Path` attribute for `gp_admin` cookie — scoped to the admin app when using basePath. */
export function getGpAdminCookiePath(): string {
  return getAdminBasePath() || "/";
}

export function clearGpAdminCookie(): void {
  if (typeof document === "undefined") return;
  const paths = new Set<string>(["/"]);
  const b = getAdminBasePath();
  if (b) paths.add(b);
  for (const p of paths) {
    document.cookie = `gp_admin=; Path=${p}; Max-Age=0; SameSite=Lax`;
  }
}

/** Normalize pathname/href for sidebar active-state matching (shortcut vs /dashboard paths). */
export function normalizeAdminNavPath(path: string): string {
  let p = (path || "/").replace(/\/+$/, "") || "/";
  if (p === "/dashboard") return "/dashboard";
  if (p.startsWith("/dashboard/")) {
    return p.slice("/dashboard".length) || "/";
  }
  return p;
}

export function isAdminNavActive(
  pathname: string,
  href: string,
  opts?: { exact?: boolean }
): boolean {
  const current = normalizeAdminNavPath(pathname);
  const target = normalizeAdminNavPath(href);
  if (opts?.exact || target === "/dashboard") {
    return current === target;
  }
  return current === target || current.startsWith(`${target}/`);
}
