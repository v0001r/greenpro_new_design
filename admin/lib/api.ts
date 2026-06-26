import axios, {
  type AxiosError,
  type AxiosRequestHeaders,
  type InternalAxiosRequestConfig,
} from "axios";
import {
  beginAdminApiActionLock,
  endAdminApiActionLock,
  shouldAdminApiRequestLock,
} from "@/lib/adminActionLock";
import { toast } from "@/lib/toast";
import { adminPath, clearGpAdminCookie } from "@/lib/adminBasePath";
import { assertRenewApiPath, resolveRenewApiUrl } from "@/lib/renew/resolveRenewApiUrl";
import { BASE_PATH } from "@/lib/publicPath";

/** Hosts that trigger Chrome Local Network Access when a public origin fetches them. */
function isLoopbackOrPrivateHostname(hostname: string): boolean {
  const h = hostname.replace(/^\[|\]$/g, "").toLowerCase();
  if (!h) return false;
  if (h === "localhost" || h === "::1" || h === "0.0.0.0") return true;
  if (h.endsWith(".localhost")) return true;
  if (h.endsWith(".local")) return true;
  if (h.startsWith("127.")) return true;
  if (h.startsWith("10.")) return true;
  if (h.startsWith("192.168.")) return true;
  if (h.startsWith("169.254.")) return true;
  const m = /^172\.(\d+)\./.exec(h);
  if (m) {
    const n = Number(m[1]);
    if (n >= 16 && n <= 31) return true;
  }
  return false;
}

/**
 * When the app is served from a normal public host (e.g. Vercel) but env still points
 * at localhost / RFC1918 (common misconfiguration), use same-origin `/admin/api` so
 * Next rewrites handle the backend — avoids Chrome "access other apps on this device".
 */
function shouldUseSameOriginApiInsteadOfCrossOriginPrivate(apiUrl: URL): boolean {
  if (typeof window === "undefined") return false;
  if (isLoopbackOrPrivateHostname(window.location.hostname)) return false;
  return isLoopbackOrPrivateHostname(apiUrl.hostname);
}

/**
 * Admin UI on :3004 + API on :3000 is still cross-origin — use Next `/admin/renew/*` proxy.
 */
function shouldProxyRenewViaAdminOrigin(apiBase: string): boolean {
  if (typeof window === "undefined") return false;
  if (!apiBase.startsWith("http://") && !apiBase.startsWith("https://")) return false;
  try {
    return new URL(apiBase).origin !== window.location.origin;
  } catch {
    return false;
  }
}

/**
 * Prefer NEXT_PUBLIC_API_URL; falls back to NEXT_PUBLIC_API_BASE_URL.
 * Dev (avoid CORS): leave both unset — same-origin rewrite target is `${BASE_PATH}/api`.
 * Axios paths are like `/auth/login`, `/admin/...`; some calls use `/api/...` when
 * backend route is under `/api`.
 * Or set NEXT_PUBLIC_* to a full backend URL (needs CORS).
 */
export function getPublicApiBaseUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    "https://gp-backend-siab.onrender.com";
  let trimmed = raw.trim().replace(/\/+$/, "");
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    try {
      const apiUrl = new URL(trimmed);
      if (shouldUseSameOriginApiInsteadOfCrossOriginPrivate(apiUrl)) {
        return `${BASE_PATH}/api`;
      }
    } catch {
      /* malformed URL — fall through */
    }
    return trimmed;
  }
  if (trimmed.startsWith(`${BASE_PATH}/`) || trimmed === BASE_PATH) {
    return trimmed;
  }
  if (trimmed.startsWith("/")) {
    return `${BASE_PATH}${trimmed}`;
  }
  return trimmed;
}

const baseURL = getPublicApiBaseUrl();

/** When path is or contains a full CDN URL, return it directly (never prefix API host). */
function unwrapPathToAbsoluteUrl(path: string): string | null {
  let s = path.trim().replace(/\\/g, "/");
  if (!s) return null;
  s = s.replace(/^\/+(?=https?:\/)/i, "");
  if (!/^https?:\/\//i.test(s)) return null;

  const unwrapped = s.replace(/^https?:\/\/[^/]+\/(?=https?:\/\/)/i, "");
  const urls = unwrapped.match(/https?:\/\/[^\s"'<>]+/gi);
  if (!urls?.length) return unwrapped.replace(/\/+$/, "");

  const cdn = urls.find((u) => /cloudfront\.net|amazonaws\.com|\/uploads\//i.test(u));
  return (cdn ?? urls[urls.length - 1]!).replace(/\/+$/, "");
}

/** Absolute URL in the browser for same-origin proxy or full backend URL. */
export function resolveClientApiUrl(path: string): string {
  const embedded = unwrapPathToAbsoluteUrl(path);
  if (embedded) return embedded;

  const p = path.startsWith("/") ? path : `/${path}`;
  const base = getPublicApiBaseUrl().replace(/\/+$/, "");

  // Renew on API root: when UI origin ≠ API origin (e.g. admin :3004, Nest :3000), proxy via Next.
  if (p.startsWith("/renew/") && shouldProxyRenewViaAdminOrigin(base)) {
    const proxyPath = `${BASE_PATH}${p}`;
    return new URL(proxyPath, window.location.origin).href;
  }
  // Avoid `/admin/api/api/admin/...` when base ends with `/api` and path starts with `/api/`.
  let normalizedPath = p;
  if (/\/api$/i.test(base) && normalizedPath.startsWith("/api/")) {
    normalizedPath = normalizedPath.slice(4) || "/";
  }
  // Admin routes are mounted at `/admin/*` on backend root (not `/api/admin/*`).
  const isRootMountedPath =
    normalizedPath.startsWith("/renew/") ||
    normalizedPath.startsWith("/admin/") ||
    normalizedPath.startsWith("/website/") ||
    normalizedPath.startsWith("/categories") ||
    normalizedPath.startsWith("/category") ||
    normalizedPath.startsWith("/addCategory") ||
    normalizedPath.startsWith("/countries") ||
    normalizedPath.startsWith("/states") ||
    normalizedPath.startsWith("/product-registration") ||
    normalizedPath.startsWith("/product/") ||
    normalizedPath.startsWith("/products/") ||
    normalizedPath.startsWith("/documents/") ||
    normalizedPath === "/documents" ||
    normalizedPath === "/product";
  const normalizedBase = isRootMountedPath ? base.replace(/\/api$/i, "") : base;
  // Avoid duplicated `/admin/admin/*` when app runs with `basePath=/admin`
  // and callers already pass `/admin/*` API paths.
  if (
    isRootMountedPath &&
    normalizedBase === BASE_PATH &&
    normalizedPath.startsWith(`${BASE_PATH}/`)
  ) {
    normalizedPath = normalizedPath.slice(BASE_PATH.length) || "/";
  }
  const joined = normalizedBase ? `${normalizedBase}${normalizedPath}` : normalizedPath;
  if (joined.startsWith("http://") || joined.startsWith("https://")) {
    return unwrapPathToAbsoluteUrl(joined) ?? joined;
  }
  if (typeof window !== "undefined") {
    return new URL(joined.startsWith("/") ? joined : `/${joined}`, window.location.origin).toString();
  }
  return joined;
}

/** Auth endpoints live at `/auth/*` on this backend (not under `/api`). */
export function resolveAuthApiUrl(path: string): string {
  const p = path.startsWith("/") ? path : `/${path}`;
  const base = getPublicApiBaseUrl().replace(/\/+$/, "");
  const authBase = base.replace(/\/api$/i, "");
  const joined = authBase ? `${authBase}${p}` : p;
  if (joined.startsWith("http://") || joined.startsWith("https://")) return joined;
  if (typeof window !== "undefined") {
    return new URL(joined.startsWith("/") ? joined : `/${joined}`, window.location.origin).toString();
  }
  return joined;
}

export const api = axios.create({
  baseURL,
  headers: { "Content-Type": "application/json" },
  // Prevent "infinite loading" when backend is slow/unreachable.
  // Fast-fail so pages can render an error state instead of hanging.
  timeout: 15000,
});

/**
 * Uploads must NOT use the default `axios` instance: the global response interceptor
 * calls `handleSessionExpiredRedirect()` on 401 before multipart retry logic runs,
 * which aborts the XHR (Network tab shows "canceled") and breaks token refresh.
 */
const multipartClient = axios.create({
  timeout: 15000,
});

type LockableAxiosConfig = InternalAxiosRequestConfig & {
  _adminActionLockHeld?: boolean;
};

function attachAdminActionLockInterceptors(client: typeof api): void {
  client.interceptors.request.use((config: LockableAxiosConfig) => {
    if (shouldAdminApiRequestLock(config)) {
      config._adminActionLockHeld = true;
      beginAdminApiActionLock();
    }
    return config;
  });

  client.interceptors.response.use(
    (response) => {
      const cfg = response.config as LockableAxiosConfig;
      if (cfg._adminActionLockHeld) {
        cfg._adminActionLockHeld = false;
        endAdminApiActionLock();
      }
      return response;
    },
    (error: AxiosError) => {
      const cfg = error.config as LockableAxiosConfig | undefined;
      if (cfg?._adminActionLockHeld) {
        cfg._adminActionLockHeld = false;
        endAdminApiActionLock();
      }
      return Promise.reject(error);
    }
  );
}

attachAdminActionLockInterceptors(api);
attachAdminActionLockInterceptors(multipartClient);

function normalizeStatusArray(value: unknown): number[] | null {
  if (typeof value === "number" && Number.isFinite(value)) return [value];
  if (Array.isArray(value)) {
    const nums = value
      .map((v) => (typeof v === "number" ? v : Number(v)))
      .filter((n) => Number.isFinite(n));
    return nums.length ? nums : null;
  }
  if (typeof value === "string" && value.trim()) {
    const n = Number(value);
    if (Number.isFinite(n)) return [n];
  }
  return null;
}

function isJsonLikeBody(config: InternalAxiosRequestConfig): boolean {
  const h = config.headers;
  const ct = String(
    (h && (h as Record<string, unknown>)["Content-Type"]) ||
      (h && (h as Record<string, unknown>)["content-type"]) ||
      ""
  );
  return !ct || ct.toLowerCase().includes("application/json");
}

/** Nest mounts some admin modules under `/api/admin/*` (e.g. renew product discontinue). */
function isApiPrefixedAdminRoute(url: string): boolean {
  const path = String(url ?? "").split("?")[0];
  return path.startsWith("/api/admin/");
}

/** If base already ends with `/api`, strip a leading `/api` from the path to avoid `/api/api/...`. */
function dedupeApiPrefixInUrl(config: InternalAxiosRequestConfig): void {
  const base = String(config.baseURL ?? "").replace(/\/+$/, "");
  const url = config.url;
  if (typeof url !== "string" || !url.startsWith("/api/")) return;
  if (isApiPrefixedAdminRoute(url)) return;
  if (!/\/api$/i.test(base)) return;
  config.url = url.slice(4);
}

/**
 * Backend admin endpoints are mounted at `/admin/*` (not `/api/admin/*`).
 * If baseURL ends with `/api`, route these requests through backend root.
 */
function routeAdminRequestsViaBackendRoot(config: InternalAxiosRequestConfig): void {
  const url = String(config.url ?? "");
  if (isApiPrefixedAdminRoute(url)) return;
  if (!url.startsWith("/admin/")) return;
  const base = String(config.baseURL ?? "").replace(/\/+$/, "");
  if (!/\/api$/i.test(base)) return;
  config.baseURL = base.replace(/\/api$/i, "");
}

/**
 * Some backend routes are intentionally mounted at root (without `/api` prefix).
 * Keep category endpoints aligned with Swagger:
 * - /categories
 * - /category
 * - /addCategory
 */
function routeCategoryRequestsViaBackendRoot(config: InternalAxiosRequestConfig): void {
  const url = String(config.url ?? "");
  const isCategoryRootRoute =
    url.startsWith("/categories") ||
    url.startsWith("/category") ||
    url.startsWith("/addCategory");
  if (!isCategoryRootRoute) return;
  const base = String(config.baseURL ?? "").replace(/\/+$/, "");
  if (!/\/api$/i.test(base)) return;
  config.baseURL = base.replace(/\/api$/i, "");
}

/** Geography endpoints are mounted at `/countries` and `/states` on backend root (not under `/api`). */
function routeGeographyRequestsViaBackendRoot(config: InternalAxiosRequestConfig): void {
  const url = String(config.url ?? "").split("?")[0];
  const isGeographyRootRoute = url.startsWith("/countries") || url.startsWith("/states");
  if (!isGeographyRootRoute) return;
  const base = String(config.baseURL ?? "").replace(/\/+$/, "");
  if (!/\/api$/i.test(base)) return;
  config.baseURL = base.replace(/\/api$/i, "");
}

/** Newsletter / public site routes are mounted at `/website/*` on backend root (not under `/api`). */
function routeWebsiteRequestsViaBackendRoot(config: InternalAxiosRequestConfig): void {
  const url = String(config.url ?? "");
  if (!url.startsWith("/website/")) return;
  const base = String(config.baseURL ?? "").replace(/\/+$/, "");
  if (!/\/api$/i.test(base)) return;
  config.baseURL = base.replace(/\/api$/i, "");
}

/** Payments endpoints are mounted at `/payments/*` on backend root (not under `/api`). */
function routePaymentsRequestsViaBackendRoot(config: InternalAxiosRequestConfig): void {
  const url = String(config.url ?? "");
  if (!url.startsWith("/payments")) return;
  const base = String(config.baseURL ?? "").replace(/\/+$/, "");
  if (!/\/api$/i.test(base)) return;
  config.baseURL = base.replace(/\/api$/i, "");
}

/** Renew routes (`/renew/details`, `/renew/admin/*`, section POSTs) are on API root, not `/api/renew`. */
function routeRenewRequestsViaBackendRoot(config: InternalAxiosRequestConfig): void {
  const raw = String(config.url ?? "").split("?")[0];
  const pathOnly = raw.replace(/^https?:\/\/[^/]+/i, "") || raw;
  const isRenew =
    pathOnly.startsWith("/renew/") ||
    pathOnly.startsWith(`${BASE_PATH}/renew/`) ||
    pathOnly.includes("/renew/");
  if (!isRenew) return;
  const base = String(config.baseURL ?? "").replace(/\/+$/, "");
  if (!/\/api$/i.test(base)) return;
  config.baseURL = base.replace(/\/api$/i, "");
}

/** Product registration + product CRUD are mounted at backend root (Swagger: /product-registration, /product). */
function routeProductRootRequestsViaBackendRoot(config: InternalAxiosRequestConfig): void {
  const url = String(config.url ?? "").split("?")[0];
  const isProductRootRoute =
    url.startsWith("/product-registration") ||
    url.startsWith("/product/") ||
    url.startsWith("/products/");
  if (!isProductRootRoute) return;
  const base = String(config.baseURL ?? "").replace(/\/+$/, "");
  if (!/\/api$/i.test(base)) return;
  config.baseURL = base.replace(/\/api$/i, "");
}

/** Backend expects `status: number[]` while some callers still send `productStatus`. */
function applyAdminProductsListBodyShim(config: InternalAxiosRequestConfig): void {
  if (String(config.method ?? "get").toLowerCase() !== "post") return;
  const path = String(config.url ?? "").split("?")[0].toLowerCase();
  const isAdminProductsBodyRoute =
    path.includes("admin/products/list") || path.includes("admin/products/export");
  if (!isAdminProductsBodyRoute) return;
  const data = config.data;
  if (!data || typeof data !== "object") return;
  if (typeof FormData !== "undefined" && data instanceof FormData) return;
  if (typeof ArrayBuffer !== "undefined" && data instanceof ArrayBuffer) return;
  if (!isJsonLikeBody(config)) return;
  if (!Object.prototype.hasOwnProperty.call(data, "productStatus")) return;
  const json = { ...(data as Record<string, unknown>) };
  const arr = normalizeStatusArray(json.productStatus);
  if (arr) json.status = arr;
  delete json.productStatus;
  config.data = json;
}

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  if (typeof window !== "undefined") {
    config.baseURL = getPublicApiBaseUrl();
  }
  return config;
});

/** Block Next page paths and normalize relative `/renew/*` to resolved API/proxy URLs. */
function normalizeRenewClientRequest(config: InternalAxiosRequestConfig): void {
  const raw = String(config.url ?? "");
  if (!raw) return;

  const pathOnly = raw.replace(/^https?:\/\/[^/]+/i, "").split("?")[0] || raw;
  assertRenewApiPath(pathOnly);

  const renewPath = pathOnly.startsWith(`${BASE_PATH}/renew/`)
    ? pathOnly.slice(BASE_PATH.length)
    : pathOnly.startsWith("/renew/")
      ? pathOnly
      : null;

  if (!renewPath) return;

  if (raw.startsWith("http://") || raw.startsWith("https://")) {
    const resolved = resolveRenewApiUrl(renewPath);
    if (resolved !== raw.split("?")[0]) {
      const qs = raw.includes("?") ? raw.slice(raw.indexOf("?")) : "";
      config.url = `${resolved}${qs}`;
    }
    return;
  }

  config.url = resolveRenewApiUrl(renewPath);
}

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  routeAdminRequestsViaBackendRoot(config);
  routeRenewRequestsViaBackendRoot(config);
  routeWebsiteRequestsViaBackendRoot(config);
  routeCategoryRequestsViaBackendRoot(config);
  routeGeographyRequestsViaBackendRoot(config);
  routePaymentsRequestsViaBackendRoot(config);
  routeProductRootRequestsViaBackendRoot(config);
  dedupeApiPrefixInUrl(config);
  normalizeRenewClientRequest(config);
  applyAdminProductsListBodyShim(config);
  return config;
});

function parseRefreshResponse(data: unknown): {
  accessToken: string;
  refreshToken?: string;
} | null {
  if (!data || typeof data !== "object") return null;
  const root = data as Record<string, unknown>;
  const inner =
    root.data && typeof root.data === "object"
      ? (root.data as Record<string, unknown>)
      : root;
  const accessToken =
    (typeof inner.accessToken === "string" && inner.accessToken) ||
    (typeof inner.access_token === "string" && inner.access_token) ||
    (typeof root.access_token === "string" && root.access_token) ||
    "";
  const refreshToken =
    (typeof inner.refreshToken === "string" && inner.refreshToken) ||
    (typeof inner.refresh_token === "string" && inner.refresh_token) ||
    undefined;
  if (!accessToken) return null;
  return { accessToken, refreshToken };
}

/** POST body key: override if your API uses a different DTO (e.g. refresh_token). */
const REFRESH_BODY_KEY =
  process.env.NEXT_PUBLIC_AUTH_REFRESH_BODY_KEY || "refreshToken";

/**
 * Refresh path: set NEXT_PUBLIC_AUTH_REFRESH_PATH if yours differs (e.g. /auth/refresh-token).
 * Default matches common NestJS: POST /auth/refresh { refreshToken }
 */
const REFRESH_PATH =
  process.env.NEXT_PUBLIC_AUTH_REFRESH_PATH || "/auth/refresh";

let refreshInFlight: Promise<boolean> | null = null;
let sessionRedirectInProgress = false;
let logoutInProgress = false;
const SESSION_DURATION_MS = 24 * 60 * 60 * 1000;
const LOGIN_AT_KEY = "loginAt";

function responseMessage(data: unknown): string {
  if (typeof data === "string") return data;
  if (!data || typeof data !== "object") return "";
  const o = data as Record<string, unknown>;
  if (typeof o.message === "string") return o.message;
  if (Array.isArray(o.message)) return o.message.map(String).join(", ");
  if (typeof o.error === "string") return o.error;
  return "";
}

function looksLikeAuthExpired(error: AxiosError): boolean {
  const status = error.response?.status;
  // 401 means unauthenticated/expired token.
  // 403 can be valid RBAC denial for staff and should NOT force logout by itself.
  if (status === 401) return true;
  if (status === 403) return false;
  // 5xx: server faults — do not treat response text (e.g. "Unauthorized") as session expiry
  // or the app will hard-redirect to login instead of showing the real error.
  if (typeof status === "number" && status >= 500) return false;
  const msg = responseMessage(error.response?.data).toLowerCase();
  if (!msg) return false;
  return (
    msg.includes("jwt expired") ||
    msg.includes("token expired") ||
    msg.includes("session expired") ||
    msg.includes("invalid token") ||
    msg.includes("unauthorized")
  );
}

function handleSessionExpiredRedirect() {
  if (typeof window === "undefined" || sessionRedirectInProgress) return;
  sessionRedirectInProgress = true;

  clearClientAuthState();
  toast.error("Session expired. Please login again.");
  const loginPath = adminPath("/login");
  const loginUrl = `${loginPath}?sessionExpired=1`;
  if (window.location.pathname !== loginPath || !window.location.search.includes("sessionExpired=1")) {
    window.location.replace(loginUrl);
    return;
  }
  sessionRedirectInProgress = false;
}

export function getLoginAt(): number | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(LOGIN_AT_KEY);
  if (!raw) return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

export function setLoginAt(ts: number = Date.now()) {
  if (typeof window === "undefined") return;
  localStorage.setItem(LOGIN_AT_KEY, String(ts));
}

export function isSessionExpired(nowMs: number = Date.now()): boolean {
  const loginAt = getLoginAt();
  if (!loginAt) return false;
  return nowMs - loginAt >= SESSION_DURATION_MS;
}

export function clearClientAuthState() {
  clearStoredTokens();
  setAuthToken(null);
  clearGpAdminCookie();
  if (typeof window === "undefined") return;
  localStorage.removeItem("user");
  localStorage.removeItem("permissions");
  localStorage.removeItem("userPermissions");
  localStorage.removeItem("rbacPermissions");
  localStorage.removeItem("allowedPermissions");
}

export async function logout(opts?: { redirectToLogin?: boolean; reason?: "manual" | "expired" | "unauthorized" }) {
  const redirectToLogin = opts?.redirectToLogin ?? true;
  if (typeof window === "undefined") return;
  if (logoutInProgress) return;
  logoutInProgress = true;
  try {
    const accessToken = getStoredToken();
    const refreshToken = localStorage.getItem("refreshToken");
    if (accessToken) {
      await axios.post(
        `${BASE_PATH}/auth/logout`,
        refreshToken ? { refreshToken } : {},
        {
          headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
          timeout: 15000,
        }
      );
    }
  } catch {
    // Fail-safe logout: continue local clear + redirect even when API fails.
  } finally {
    clearClientAuthState();
    if (redirectToLogin) {
      const loginPath = adminPath("/login");
      const qs = opts?.reason === "expired" ? "?sessionExpired=1" : "";
      window.location.replace(`${loginPath}${qs}`);
    }
    logoutInProgress = false;
  }
}

/**
 * Uses stored refresh token to obtain a new access token (no Bearer on this call).
 * Returns false if refresh fails or no refresh token.
 */
export async function refreshAccessToken(): Promise<boolean> {
  if (typeof window === "undefined") return false;
  if (refreshInFlight) return refreshInFlight;

  refreshInFlight = (async () => {
    try {
      const rt = localStorage.getItem("refreshToken");
      if (!rt) return false;

      const url = resolveAuthApiUrl(REFRESH_PATH);
      const body = { [REFRESH_BODY_KEY]: rt };

      const { data } = await axios.post(url, body, {
        headers: { "Content-Type": "application/json" },
        timeout: 15000,
      });

      const parsed = parseRefreshResponse(data);
      if (!parsed) return false;

      setStoredTokens({
        accessToken: parsed.accessToken,
        refreshToken: parsed.refreshToken ?? rt,
      });
      setAuthToken(parsed.accessToken);
      return true;
    } catch {
      return false;
    } finally {
      refreshInFlight = null;
    }
  })();

  return refreshInFlight;
}

/** Path only (no query), for matching public auth routes. */
function requestPathForMatch(cfg: InternalAxiosRequestConfig): string {
  const urlPart = String(cfg.url ?? "").trim();
  const basePart = String(cfg.baseURL ?? "").trim();

  let combined = urlPart;
  if (!combined && basePart) {
    combined = basePart;
  } else if (combined && basePart && !combined.startsWith("http://") && !combined.startsWith("https://")) {
    try {
      const baseNorm = basePart.replace(/\/+$/, "");
      const pathNorm = combined.startsWith("/") ? combined : `/${combined}`;
      if (baseNorm.startsWith("http://") || baseNorm.startsWith("https://")) {
        combined = new URL(pathNorm, `${baseNorm}/`).toString();
      } else if (typeof window !== "undefined" && window.location?.origin) {
        const root = baseNorm.startsWith("/") ? baseNorm : `/${baseNorm}`;
        combined = new URL(pathNorm, `${window.location.origin}${root}/`).toString();
      } else {
        const root = baseNorm.startsWith("/") ? baseNorm : `/${baseNorm}`;
        combined = `${root}${pathNorm}`.replace(/\/{2,}/g, "/");
      }
    } catch {
      const baseNorm = basePart.replace(/\/+$/, "");
      const pathNorm = combined.startsWith("/") ? combined : `/${combined}`;
      combined = `${baseNorm}${pathNorm}`;
    }
  }

  if (!combined) return "";

  try {
    if (combined.startsWith("http://") || combined.startsWith("https://")) {
      return new URL(combined).pathname.toLowerCase();
    }
  } catch {
    /* ignore */
  }

  let path = (combined.split("?")[0] ?? combined).toLowerCase();
  if (path && !path.startsWith("/")) {
    path = `/${path}`;
  }
  return path;
}

function isPublicAuthPath(path: string): boolean {
  return (
    path.includes("/auth/login") ||
    path.includes("/auth/register") ||
    path.includes("/auth/signup") ||
    path.includes("/auth/forgot") ||
    path.includes("/auth/reset")
  );
}

/** Wrong current password often returns 401; must not clear session like token expiry. */
function isAdminChangePasswordPath(path: string): boolean {
  return path.includes("/admin/change-password");
}

/** Never run refresh+retry on unauthenticated auth endpoints (avoids duplicate/canceled login XHRs). */
function isPublicAuthRequest(cfg: InternalAxiosRequestConfig): boolean {
  const p = requestPathForMatch(cfg);
  if (isPublicAuthPath(p)) return true;
  // Fallback: some axios builds leave odd url/baseURL shapes — avoid treating login 401 as "session expired".
  const raw = `${cfg.baseURL ?? ""}${cfg.url ?? ""}`;
  return /(^|\/)auth\/(login|register|signup|forgot|reset)/i.test(raw);
}

type RetryConfig = InternalAxiosRequestConfig & { _retry?: boolean };

api.interceptors.response.use(
  (r) => r,
  (error: AxiosError) => {
    const cfg = error.config as RetryConfig | undefined;
    if (!cfg || cfg._retry) return Promise.reject(error);
    if (isPublicAuthRequest(cfg)) {
      // Login/forgot/reset endpoints are intentionally unauthenticated.
      // Do not treat their 401 responses as "session expired" redirects.
      return Promise.reject(error);
    }
    const status = error.response?.status;
    if (status === 401) {
      const path = requestPathForMatch(cfg);
      if (!isAdminChangePasswordPath(path)) {
        handleSessionExpiredRedirect();
      }
      return Promise.reject(error);
    }
    if (status !== 401) {
      if (looksLikeAuthExpired(error)) {
        const path = requestPathForMatch(cfg);
        if (!isAdminChangePasswordPath(path)) {
          handleSessionExpiredRedirect();
        }
      }
      return Promise.reject(error);
    }
    return Promise.reject(error);
  }
);

// Some pages still use plain axios directly; enforce the same session-expiry redirect there.
axios.interceptors.response.use(
  (r) => r,
  (error: AxiosError) => {
    const cfg = error.config as InternalAxiosRequestConfig | undefined;
    if (!cfg) return Promise.reject(error);
    if (isPublicAuthRequest(cfg)) {
      // Same guard for plain axios calls to public auth endpoints.
      return Promise.reject(error);
    }
    if (looksLikeAuthExpired(error)) {
      const path = requestPathForMatch(cfg);
      if (!isAdminChangePasswordPath(path)) {
        handleSessionExpiredRedirect();
      }
    }
    return Promise.reject(error);
  }
);

/** Call after login (or on app load if you restore from storage). */
export function setAuthToken(token: string | null) {
  if (token) {
    api.defaults.headers.common.Authorization = `Bearer ${token}`;
  } else {
    delete api.defaults.headers.common.Authorization;
  }
}

/** Read token from localStorage (client only). */
export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  // Prefer the new key; fall back to older stored key for compatibility.
  return localStorage.getItem("accessToken") || localStorage.getItem("access_token");
}

/**
 * Attach Bearer on every request from storage so PATCH/DELETE always carry auth
 * (avoids races before `setAuthToken` defaults apply, or stale defaults).
 * Skips unauthenticated auth routes (e.g. login) so an old token does not break them.
 */
api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  if (typeof window === "undefined") return config;
  const path = String(config.url ?? "").replace(/^\//, "");
  if (path.startsWith("auth/login") || path.startsWith("auth/register") || path.startsWith("auth/forgot")) {
    return config;
  }
  // Enforce 24h fixed session lifetime on every API call.
  if (isSessionExpired()) {
    handleSessionExpiredRedirect();
    return Promise.reject(new axios.AxiosError("Session expired", "ERR_SESSION_EXPIRED", config));
  }
  const token = getStoredToken();
  if (token) {
    config.headers = config.headers ?? {};
    const h = config.headers as AxiosRequestHeaders;
    h.Authorization = `Bearer ${token}`;
  }
  return config;
});

export function setStoredTokens(tokens: {
  accessToken: string;
  refreshToken?: string;
}) {
  if (typeof window === "undefined") return;
  localStorage.setItem("accessToken", tokens.accessToken);
  // Keep the old key too, so existing code keeps working.
  localStorage.setItem("access_token", tokens.accessToken);
  if (tokens.refreshToken) {
    localStorage.setItem("refreshToken", tokens.refreshToken);
  }
}

export function clearStoredTokens() {
  if (typeof window === "undefined") return;
  localStorage.removeItem("accessToken");
  localStorage.removeItem("access_token");
  localStorage.removeItem("refreshToken");
  localStorage.removeItem(LOGIN_AT_KEY);
}

/**
 * FormData uploads: avoids forcing JSON Content-Type on the shared instance.
 * Uses the same base URL and Bearer token as `api`.
 */
export async function postMultipart<T = unknown>(
  url: string,
  fd: FormData,
  options?: { timeoutMs?: number }
): Promise<{ data: T }> {
  const path = url.startsWith("/") ? url : `/${url}`;
  const fullURL = resolveClientApiUrl(path);
  const timeout = options?.timeoutMs ?? 15_000;

  const multipartConfig = (bearer: string | null) => ({
    headers: {
      ...(bearer ? { Authorization: `Bearer ${bearer}` } : {}),
    },
    timeout,
    // Let the browser set multipart boundary (do not force application/json from defaults).
    transformRequest: [
      (data: unknown, headers: AxiosRequestHeaders) => {
        if (typeof FormData !== "undefined" && data instanceof FormData) {
          if (headers) delete headers["Content-Type"];
        }
        return data;
      },
    ],
  });

  const token = getStoredToken();
  try {
    return await multipartClient.post<T>(fullURL, fd, multipartConfig(token));
  } catch (e) {
    if (axios.isAxiosError(e)) {
      if (e.response?.status === 401) {
        const ok = await refreshAccessToken();
        if (ok) {
          return await multipartClient.post<T>(
            fullURL,
            fd,
            multipartConfig(getStoredToken())
          );
        }
      }
      if (looksLikeAuthExpired(e)) handleSessionExpiredRedirect();
    }
    throw e;
  }
}

/** PATCH with FormData (e.g. edit category with optional image). */
export async function patchMultipart<T = unknown>(
  url: string,
  fd: FormData
): Promise<{ data: T }> {
  const path = url.startsWith("/") ? url : `/${url}`;
  const fullURL = resolveClientApiUrl(path);

  const multipartConfig = (bearer: string | null) => ({
    headers: {
      ...(bearer ? { Authorization: `Bearer ${bearer}` } : {}),
    },
    timeout: 15000,
    // Let the browser set multipart boundary (do not force application/json from defaults).
    transformRequest: [
      (data: unknown, headers: AxiosRequestHeaders) => {
        if (typeof FormData !== "undefined" && data instanceof FormData) {
          if (headers) delete headers["Content-Type"];
        }
        return data;
      },
    ],
  });

  const token = getStoredToken();
  try {
    return await multipartClient.patch<T>(fullURL, fd, multipartConfig(token));
  } catch (e) {
    if (axios.isAxiosError(e)) {
      if (e.response?.status === 401) {
        const ok = await refreshAccessToken();
        if (ok) {
          return await multipartClient.patch<T>(
            fullURL,
            fd,
            multipartConfig(getStoredToken())
          );
        }
      }
      if (looksLikeAuthExpired(e)) handleSessionExpiredRedirect();
    }
    throw e;
  }
}

/** PUT with FormData (e.g. replace standard PDF). */
export async function putMultipart<T = unknown>(
  url: string,
  fd: FormData
): Promise<{ data: T }> {
  const path = url.startsWith("/") ? url : `/${url}`;
  const fullURL = resolveClientApiUrl(path);
  const multipartConfig = (bearer: string | null) => ({
    headers: {
      ...(bearer ? { Authorization: `Bearer ${bearer}` } : {}),
    },
    timeout: 15000,
    transformRequest: [
      (data: unknown, headers: AxiosRequestHeaders) => {
        if (typeof FormData !== "undefined" && data instanceof FormData) {
          if (headers) delete headers["Content-Type"];
        }
        return data;
      },
    ],
  });
  const token = getStoredToken();
  try {
    return await multipartClient.put<T>(fullURL, fd, multipartConfig(token));
  } catch (e) {
    if (axios.isAxiosError(e)) {
      if (e.response?.status === 401) {
        const ok = await refreshAccessToken();
        if (ok) {
          return await multipartClient.put<T>(fullURL, fd, multipartConfig(getStoredToken()));
        }
      }
      if (looksLikeAuthExpired(e)) handleSessionExpiredRedirect();
    }
    throw e;
  }
}
