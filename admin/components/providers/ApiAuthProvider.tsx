"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { getStoredToken, isSessionExpired, logout, setAuthToken } from "@/lib/api";

type AuthContextValue = {
  ready: boolean;
  authenticated: boolean;
  /** Call right after writing tokens (e.g. login) so protected routes see `authenticated` before navigation. */
  recomputeAuth: () => void;
};

const AuthContext = createContext<AuthContextValue>({
  ready: false,
  authenticated: false,
  recomputeAuth: () => {},
});
const LAST_PROTECTED_PATH_KEY = "lastProtectedPath";

function isPublicPath(pathname: string): boolean {
  const loginPath = "/login";
  const forgotPath = "/forgot-password";
  return pathname === loginPath || pathname.startsWith(`${forgotPath}`);
}

export function ApiAuthProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);

  const recomputeAuth = useCallback(() => {
    const token = getStoredToken();
    setAuthToken(token);
    if (!token || isSessionExpired()) {
      setAuthenticated(false);
      return;
    }
    setAuthenticated(true);
  }, []);

  const evaluateSession = async () => {
    const token = getStoredToken();
    setAuthToken(token);
    if (!token) {
      setAuthenticated(false);
      return;
    }
    if (isSessionExpired()) {
      await logout({ reason: "expired" });
      setAuthenticated(false);
      return;
    }
    setAuthenticated(true);
  };

  useEffect(() => {
    void evaluateSession().finally(() => setReady(true));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!ready) return;
    void evaluateSession();
    const token = getStoredToken();
    if (!isPublicPath(pathname) && token) {
      // Remember last protected location to restore after manual login URL visits.
      localStorage.setItem(LAST_PROTECTED_PATH_KEY, pathname);
    }
    // Route-level protection on client transitions.
    if (!isPublicPath(pathname) && !token) {
      router.replace("/login");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, ready, router]);

  useEffect(() => {
    // Idle expiry check every 60s.
    const id = window.setInterval(() => {
      if (isSessionExpired()) {
        void logout({ reason: "expired" });
      }
    }, 60_000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    // Background tabs can throttle timers heavily.
    // Re-check immediately when user returns to the tab/window.
    const onWake = () => {
      if (isSessionExpired()) {
        void logout({ reason: "expired" });
      }
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") onWake();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("focus", onWake);
    return () => {
      window.removeEventListener("focus", onWake);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, []);

  useEffect(() => {
    // Cross-tab logout/session sync.
    const onStorage = (event: StorageEvent) => {
      if (!event.key) return;
      if (
        event.key === "accessToken" ||
        event.key === "access_token" ||
        event.key === "refreshToken" ||
        event.key === "loginAt"
      ) {
        recomputeAuth();
        const token = getStoredToken();
        if (!token && !isPublicPath(window.location.pathname)) {
          router.replace("/login");
        }
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [router, recomputeAuth]);

  const value = useMemo(
    () => ({ ready, authenticated, recomputeAuth }),
    [ready, authenticated, recomputeAuth]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuthState() {
  return useContext(AuthContext);
}
