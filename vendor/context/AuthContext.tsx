'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import Cookies from 'js-cookie';
import { authService } from '@/services/auth.service';
import { vendorService } from '@/services/vendor.service';
import { stripVendorBasePath, vendorPath } from '@/lib/publicPath';
import {
  getVendorAccountStatus,
  isVendorAccountStatusKnown,
  getVendorLoginBlockMessage,
  isVendorAccountFullyActive,
  parseVendorProfilePayload,
  vendorAuthUserFromProfilePayload,
} from '@/lib/vendorProfile';
import {
  isPartnerAccountActive,
  isPartnerLoginAllowed,
  isVendorPartnerSession,
  VENDOR_PARTNER_INACTIVE_LOGIN_MESSAGE,
} from '@/lib/vendorPartnerLogin';
import {
  clearVendorSessionCookies,
  logoutVendorInactiveAccount,
  setVendorLoginAt,
  setVendorSessionCookies,
} from '@/lib/vendorSession';

interface User {
  id: string;
  email: string;
  name: string;
  type: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  login: (email: string, password: string, captchaToken?: string, redirectTo?: string) => Promise<void>;
  logout: () => void;
  isAuthenticated: boolean;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshSessionFromProfile = React.useCallback(async () => {
    const storedToken = Cookies.get('accessToken');
    if (!storedToken) return;
    try {
      const raw = await vendorService.getProfile();
      const profile = parseVendorProfilePayload(raw);
      if (profile && isVendorAccountStatusKnown(profile) && getVendorAccountStatus(profile) === 0) {
        logoutVendorInactiveAccount();
        return;
      }
      const u = vendorAuthUserFromProfilePayload(raw);
      if (u) setUser(u);
    } catch {
      // Network / transient errors — keep existing session state.
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const storedToken = Cookies.get('accessToken');
      if (!storedToken) {
        setToken(null);
        setUser(null);
        if (!cancelled) setLoading(false);
        return;
      }
      setToken(storedToken);
      await refreshSessionFromProfile();
      if (!cancelled) setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [refreshSessionFromProfile]);

  useEffect(() => {
    if (typeof window === 'undefined' || loading || !token) return;
    const intervalId = window.setInterval(() => {
      void refreshSessionFromProfile();
    }, 120_000);
    return () => window.clearInterval(intervalId);
  }, [token, loading, refreshSessionFromProfile]);

  const login = async (email: string, password: string, captchaToken?: string, redirectTo?: string) => {
    try {
      // Only include captchaToken if it's provided and not empty
      const loginData: { email: string; password: string; captchaToken?: string } = { email, password };
      if (captchaToken && captchaToken.trim() !== '') {
        loginData.captchaToken = captchaToken;
      }
      const response = await authService.login(loginData);
      // API interceptor returns response.data; backend may still wrap payload in data
      const responseData = response?.data || response;
      const payload = responseData?.data || responseData;
      const accessToken = payload?.accessToken || payload?.access_token || payload?.token;
      const refreshToken = payload?.refreshToken || payload?.refresh_token;
      const userData = payload?.user || payload?.vendor || null;
      
      if (!accessToken) {
        throw new Error('Invalid response from server');
      }

      const loginUserType = String(
        (userData as Record<string, unknown> | null)?.type ?? ''
      )
        .trim()
        .toLowerCase();
      if (loginUserType === 'admin' || loginUserType === 'staff') {
        throw new Error('Vendor portal allows only vendor or partner users');
      }

      if (userData && !isPartnerLoginAllowed(userData)) {
        throw new Error(VENDOR_PARTNER_INACTIVE_LOGIN_MESSAGE);
      }

      setVendorLoginAt(Date.now());
      setVendorSessionCookies(accessToken, refreshToken);

      setToken(accessToken);
      const loginUserRaw = userData as Record<string, unknown> | null;
      const normalizedFromLogin: User | null =
        loginUserRaw && typeof loginUserRaw === 'object'
          ? {
              id: String(loginUserRaw.id ?? loginUserRaw.userId ?? loginUserRaw.vendorId ?? 'vendor'),
              name: String(
                loginUserRaw.name ??
                  loginUserRaw.vendorName ??
                  loginUserRaw.vendor_name ??
                  loginUserRaw.companyName ??
                  loginUserRaw.company_name ??
                  ''
              ).trim(),
              email: String(
                loginUserRaw.email ?? loginUserRaw.vendorEmail ?? loginUserRaw.vendor_email ?? ''
              ).trim(),
              type: String(loginUserRaw.type ?? 'vendor'),
            }
          : null;
      if (normalizedFromLogin?.name || normalizedFromLogin?.email) {
        setUser({
          ...normalizedFromLogin,
          name:
            normalizedFromLogin.name ||
            (normalizedFromLogin.email.includes('@')
              ? normalizedFromLogin.email.split('@')[0]
              : normalizedFromLogin.email) ||
            'Account',
        });
      } else {
        setUser(null);
      }

      // Default post-login route:
      // - If account is not fully active (vendor_status !== 1 or manufacturerStatus !== 1), force to /profile/edit
      // - Otherwise go to redirectTo (if provided) or /dashboard
      let target = redirectTo && redirectTo.startsWith('/') ? redirectTo : '/dashboard';
      target = stripVendorBasePath(target);

      try {
        const profileRes = await vendorService.getProfile();
        if (isVendorPartnerSession(profileRes) && !isPartnerAccountActive(profileRes)) {
          clearVendorSessionCookies();
          setToken(null);
          setUser(null);
          throw new Error(VENDOR_PARTNER_INACTIVE_LOGIN_MESSAGE);
        }
        if (!isVendorPartnerSession(profileRes) && !isVendorAccountFullyActive(profileRes)) {
          clearVendorSessionCookies();
          setToken(null);
          setUser(null);
          const blockMsg = getVendorLoginBlockMessage(profileRes);
          throw new Error(blockMsg || 'Your account is not verified yet. Please contact support.');
        }
        const u = vendorAuthUserFromProfilePayload(profileRes);
        if (u) setUser(u);
      } catch (statusError: any) {
        const msg = String(statusError?.message || '');
        const lower = msg.toLowerCase();
        if (
          lower.includes('not verified') ||
          lower.includes('verify') ||
          lower.includes('verification') ||
          lower.includes('otp') ||
          msg === 'Admin approval is pending' ||
          msg === 'Access restricted temporarily, contact admin'
        ) {
          throw statusError;
        }
        // If status check fails unexpectedly, keep the original target.
      }

      // Force navigation so middleware picks up the freshly written cookie immediately.
      window.location.href = vendorPath(target);
    } catch (error: any) {
      throw error;
    }
  };

  const logout = () => {
    clearVendorSessionCookies();
    setToken(null);
    setUser(null);
    // Hard navigation so middleware sees cleared cookies (same pattern as post-login).
    window.location.href = vendorPath('/login');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        login,
        logout,
        isAuthenticated: !!token,
        loading,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
