import Cookies from 'js-cookie';
import { clearVendorDashboardProfileReady } from '@/lib/vendorProfile';
import { vendorPath } from '@/lib/publicPath';

/** Match admin portal: fixed 24h session lifetime from login (wall clock), independent of JWT rotation. */
export const VENDOR_SESSION_DURATION_MS = 24 * 60 * 60 * 1000;

/** localStorage marker for session start (parity with admin `loginAt`). */
export const VENDOR_LOGIN_AT_KEY = 'vendorLoginAt';

function vendorCookieExpiresAt(): Date {
  return new Date(Date.now() + VENDOR_SESSION_DURATION_MS);
}

export function getVendorLoginAt(): number | null {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem(VENDOR_LOGIN_AT_KEY);
  if (!raw) return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

export function setVendorLoginAt(ts: number = Date.now()) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(VENDOR_LOGIN_AT_KEY, String(ts));
}

export function clearVendorLoginAt() {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(VENDOR_LOGIN_AT_KEY);
}

/** Same rule as admin `isSessionExpired`: 24h since `setVendorLoginAt`. */
export function isVendorWallClockSessionExpired(nowMs: number = Date.now()): boolean {
  const loginAt = getVendorLoginAt();
  if (!loginAt) return false;
  return nowMs - loginAt >= VENDOR_SESSION_DURATION_MS;
}

export function setVendorSessionCookies(accessToken: string, refreshToken?: string | null) {
  const exp = vendorCookieExpiresAt();
  Cookies.set('accessToken', accessToken, {
    expires: exp,
    path: '/',
    sameSite: 'lax',
  });
  if (refreshToken) {
    Cookies.set('refreshToken', refreshToken, {
      expires: exp,
      path: '/',
      sameSite: 'lax',
    });
  }
}

export function clearVendorSessionCookies() {
  Cookies.remove('accessToken', { path: '/' });
  Cookies.remove('refreshToken', { path: '/' });
  clearVendorLoginAt();
  clearVendorDashboardProfileReady();
}

export function redirectVendorToLogin() {
  if (typeof window === 'undefined') return;
  window.location.href = vendorPath('/login');
}

/** Clear session and hard-navigate to login (e.g. vendor_status became 0). */
export function logoutVendorInactiveAccount() {
  clearVendorSessionCookies();
  redirectVendorToLogin();
}
