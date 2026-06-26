import axios, { type InternalAxiosRequestConfig } from 'axios';
import Cookies from 'js-cookie';
import toast from 'react-hot-toast';
import { getBackendApiOrigin, getPublicApiBaseUrl, LOCAL_DEV_BACKEND_ORIGIN } from '@/lib/apiEnv';
import { inspectVendorProfileResponseForInactiveLogout } from '@/lib/vendorAccountGuard';
import {
  clearVendorSessionCookies,
  getVendorLoginAt,
  isVendorWallClockSessionExpired,
  setVendorLoginAt,
  setVendorSessionCookies,
} from '@/lib/vendorSession';
import { BASE_PATH, stripVendorBasePath, vendorPath } from '@/lib/publicPath';
import { decrementVendorFormBusy, incrementVendorFormBusy } from '@/lib/vendorFormBusyStore';

export { getBackendApiOrigin, getPublicApiBaseUrl };

function resolveAgainstBackendOrigin(path: string): string {
  const p = path.startsWith('/') ? path : `/${path}`;
  const origin = getBackendApiOrigin().replace(/\/+$/, '');
  return new URL(p, `${origin}/`).toString();
}

/** Absolute backend URL — always targets API host (port 3000 in dev), never the vendor UI port. */
export function resolveClientApiUrl(path: string): string {
  const p = path.startsWith('/') ? path : `/${path}`;
  const base = getPublicApiBaseUrl().replace(/\/+$/, '');
  const rootBase = getBackendApiOrigin().replace(/\/+$/, '');
  let normalizedPath = p;
  if (rootBase === BASE_PATH && p.startsWith(`${BASE_PATH}/`)) {
    normalizedPath = p.slice(BASE_PATH.length) || '/';
  }
  const joined =
    normalizedPath.startsWith('/api/') || normalizedPath === '/api'
      ? /\/api$/i.test(base)
        ? `${base}${normalizedPath === '/api' ? '' : normalizedPath.slice(4)}`
        : `${base}${normalizedPath}`
      : `${rootBase}${normalizedPath}`;
  if (joined.startsWith('http://') || joined.startsWith('https://')) return joined;
  return resolveAgainstBackendOrigin(joined);
}

/** Auth endpoints live at `/auth/*` on the backend (not under `/api`). */
export function resolveAuthApiUrl(path: string): string {
  const p = path.startsWith('/') ? path : `/${path}`;
  const authBase = getBackendApiOrigin().replace(/\/+$/, '');
  const joined = authBase ? `${authBase}${p}` : p;
  if (joined.startsWith('http://') || joined.startsWith('https://')) return joined;
  return resolveAgainstBackendOrigin(joined);
}

function resolveRequestUrl(path: string): string {
  const raw = String(path || '').trim();
  if (!raw) return raw;
  // Already an absolute URL (e.g. axios retry reuses config) — never prefix with `/`
  if (/^https?:\/\//i.test(raw)) {
    return raw;
  }
  const p = raw.startsWith('/') ? raw : `/${raw}`;
  if (p.startsWith('/auth/')) return resolveAuthApiUrl(p);
  return resolveClientApiUrl(p);
}

function extractPathAndQuery(url: string): string {
  const raw = String(url || '').trim();
  if (!raw) return raw;
  if (/^https?:\/\//i.test(raw)) {
    try {
      const u = new URL(raw);
      return `${u.pathname}${u.search}`;
    } catch {
      return raw;
    }
  }
  return raw.startsWith('/') ? raw : `/${raw}`;
}

function isRenewApiPath(pathOrUrl: string): boolean {
  const path = extractPathAndQuery(pathOrUrl).split('?')[0];
  return path.startsWith('/renew/');
}

/** Full request URL for error messages (axios config after interceptors). */
export function formatAxiosRequestUrl(
  config?: { url?: string; baseURL?: string } | null
): string {
  if (!config) return '';
  const path = String(config.url ?? '').trim();
  if (!path) return String(config.baseURL ?? '').trim();
  if (/^https?:\/\//i.test(path)) return path;
  const base = String(config.baseURL ?? '').trim().replace(/\/+$/, '');
  if (base) {
    const normalized = path.startsWith('/') ? path : `/${path}`;
    return `${base}${normalized}`;
  }
  if (path.startsWith('/auth/')) return resolveAuthApiUrl(path);
  return resolveClientApiUrl(path);
}

/**
 * Renew routes must use Nest on :3000. Never clear baseURL for these — a pathname-only
 * URL with baseURL '' resolves against the Next UI origin (:3001).
 */
function applyRenewApiHost(config: InternalAxiosRequestConfig): boolean {
  const raw = String(config.url || '');
  if (!raw || !isRenewApiPath(raw)) return false;
  const origin = getBackendApiOrigin().replace(/\/+$/, '');
  config.baseURL = origin;
  config.url = extractPathAndQuery(raw);
  return true;
}

const api = axios.create({
  baseURL: getPublicApiBaseUrl(),
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: false,
});

let isRefreshing = false;
let refreshSubscribers: Array<(token: string | null) => void> = [];
let vendorSessionRedirectInProgress = false;

function handleVendorWallClockSessionExpired() {
  if (typeof window === 'undefined' || vendorSessionRedirectInProgress) return;
  vendorSessionRedirectInProgress = true;
  clearVendorSessionCookies();
  toast.error('Session expired. Please login again.');
  const loginPath = vendorPath('/login');
  const loginUrl = `${loginPath}?sessionExpired=1`;
  const route = stripVendorBasePath(window.location.pathname || '');
  const isAuthScreen =
    route.startsWith('/login') ||
    route.startsWith('/signup') ||
    route.startsWith('/forgot-password') ||
    route.startsWith('/reset-password') ||
    route.startsWith('/verify-otp');
  if (!isAuthScreen) {
    window.location.replace(loginUrl);
    return;
  }
  vendorSessionRedirectInProgress = false;
}

const subscribeTokenRefresh = (callback: (token: string | null) => void) => {
  refreshSubscribers.push(callback);
};

const onRefreshed = (token: string | null) => {
  refreshSubscribers.forEach((callback) => callback(token));
  refreshSubscribers = [];
};

const requestTokenRefresh = async (): Promise<string | null> => {
  const refreshToken = Cookies.get('refreshToken');
  if (!refreshToken) return null;

  const refreshEndpoints = ['/auth/refresh-token', '/auth/refresh'];
  for (const endpoint of refreshEndpoints) {
    try {
      const response = await axios.post(
        resolveAuthApiUrl(endpoint),
        { refreshToken },
        {
          headers: { 'Content-Type': 'application/json' },
          withCredentials: false,
        }
      );

      const responseData = response?.data;
      const payload = responseData?.data || responseData;
      const newAccessToken = payload?.accessToken || payload?.access_token || payload?.token;
      const newRefreshToken = payload?.refreshToken || payload?.refresh_token;

      if (!newAccessToken) continue;

      setVendorSessionCookies(newAccessToken, newRefreshToken);
      return newAccessToken;
    } catch (refreshError: any) {
      if (refreshError?.response?.status === 404) {
        continue;
      }
    }
  }

  return null;
};

/** Do not send stale cookies as Bearer on public auth calls (matches Postman/Swagger; avoids backend 5xx on some servers). */
const isPublicAuthPath = (url: string) => {
  const p = url || '';
  return (
    p.includes('/auth/login') ||
    p.includes('/auth/register-vendor') ||
    p.includes('/auth/verify-otp') ||
    p.includes('/auth/resend-otp') ||
    p.includes('/auth/forgot-password') ||
    p.includes('/auth/reset-password')
  );
};

api.interceptors.request.use(
  (config) => {
    const url = String(config.url || '');
    if (url && !applyRenewApiHost(config)) {
      const resolved = resolveRequestUrl(url);
      config.url = resolved;
      config.baseURL = '';
    }
    if (isPublicAuthPath(url)) {
      return config;
    }
    if (typeof window !== 'undefined') {
      const token = Cookies.get('accessToken');
      if (token && !getVendorLoginAt()) {
        setVendorLoginAt();
      }
      if (token && isVendorWallClockSessionExpired()) {
        handleVendorWallClockSessionExpired();
        return Promise.reject(
          new axios.AxiosError('Session expired', 'ERR_SESSION_EXPIRED', config),
        );
      }
    }
    const token = Cookies.get('accessToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    if (config.data instanceof FormData) {
      const headers = config.headers;
      if (headers && typeof headers === 'object') {
        delete (headers as Record<string, unknown>)['Content-Type'];
      }
    }
    if (typeof window !== 'undefined') {
      const method = String(config.method || 'get').toLowerCase();
      if (!isPublicAuthPath(url) && method !== 'get' && method !== 'head' && method !== 'options') {
        (config as { __vendorFormBusy?: boolean }).__vendorFormBusy = true;
        incrementVendorFormBusy();
      }
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

api.interceptors.response.use(
  (response) => {
    const busyCfg = response.config as { __vendorFormBusy?: boolean };
    if (busyCfg.__vendorFormBusy) {
      busyCfg.__vendorFormBusy = false;
      decrementVendorFormBusy();
    }
    inspectVendorProfileResponseForInactiveLogout(
      response.data,
      String(response.config?.url || ''),
      String(response.config?.method || 'get')
    );
    // Keep full Axios response for binary downloads so callers can read headers
    // (e.g. content-disposition filename parsing).
    if (response.config?.responseType === 'blob') {
      return response;
    }
    return response.data;
  },
  async (error) => {
    const errCfg = error?.config as { __vendorFormBusy?: boolean } | undefined;
    if (errCfg?.__vendorFormBusy) {
      errCfg.__vendorFormBusy = false;
      decrementVendorFormBusy();
    }
    if (!error.response) {
      const attemptedUrl = formatAxiosRequestUrl(error.config);
      if (error.message?.includes('CORS') || error.code === 'ERR_NETWORK') {
        const hint = attemptedUrl
          ? ` Request URL: ${attemptedUrl}. Renew routes must use API host (e.g. http://localhost:3000/renew/...), not the Next UI port.`
          : '';
        return Promise.reject(
          new Error(
            `Network error calling API.${hint} ${error.message ?? ''}`.trim()
          )
        );
      }
    }

    const originalRequest = error.config || {};
    if (error.response?.status === 401 && !originalRequest._retry) {
      // Change-password can return 401 with a valid session when the current password is wrong.
      // Do not run refresh / logout for that case — let the profile page show inline validation.
      const reqUrl = String(originalRequest.url || '');
      const isChangePasswordRequest = reqUrl.includes('change-password');
      const body = error.response?.data;
      let apiMsg = '';
      if (body != null && typeof body === 'object' && typeof (body as { message?: unknown }).message === 'string') {
        apiMsg = String((body as { message: string }).message);
      }
      if (
        isChangePasswordRequest &&
        /current password is incorrect|incorrect current password|wrong current password/i.test(apiMsg)
      ) {
        return Promise.reject(error);
      }

      originalRequest._retry = true;

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          subscribeTokenRefresh((token) => {
            if (!token) {
              reject(error);
              return;
            }
            originalRequest.headers = originalRequest.headers || {};
            originalRequest.headers.Authorization = `Bearer ${token}`;
            resolve(api(originalRequest));
          });
        });
      }

      isRefreshing = true;
      try {
        const newToken = await requestTokenRefresh();
        onRefreshed(newToken);
        if (newToken) {
          originalRequest.headers = originalRequest.headers || {};
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
          return api(originalRequest);
        }
      } finally {
        isRefreshing = false;
      }

      clearVendorSessionCookies();
      if (typeof window !== 'undefined') {
        const route = stripVendorBasePath(window.location.pathname || '');
        const isAuthScreen =
          route.startsWith('/login') ||
          route.startsWith('/signup') ||
          route.startsWith('/forgot-password') ||
          route.startsWith('/reset-password') ||
          route.startsWith('/verify-otp');

        if (!isAuthScreen) {
          window.location.href = vendorPath('/login');
        }
      }
    }

    const reqUrl = String(originalRequest.url || '');
    if (reqUrl.includes('/auth/register-vendor') && error.response?.data != null) {
      return Promise.reject(error.response.data);
    }

    return Promise.reject(error);
  }
);

export default api;
