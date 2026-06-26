/** Nest/API — default port 3000 in local dev (admin UI may run on 3004). */
export const LOCAL_DEV_BACKEND_ORIGIN = "http://localhost:3000";

/**
 * Backend origin without `/api` suffix (e.g. `http://localhost:3000`).
 * Prefer same-origin renew paths via `resolveRenewApiUrl` in the browser.
 */
export function getBackendApiOrigin(): string {
  if (process.env.NODE_ENV === "development") {
    if (typeof window !== "undefined") {
      const { hostname, port } = window.location;
      if (hostname === "localhost" && port && port !== "3000") {
        return LOCAL_DEV_BACKEND_ORIGIN;
      }
    }
    return LOCAL_DEV_BACKEND_ORIGIN;
  }

  const raw =
    process.env.NEXT_PUBLIC_BACKEND_ORIGIN ||
    process.env.BACKEND_PROXY_TARGET ||
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    "https://gp-backend-siab.onrender.com";

  return raw.trim().replace(/\/+$/, "").replace(/\/api$/i, "");
}
